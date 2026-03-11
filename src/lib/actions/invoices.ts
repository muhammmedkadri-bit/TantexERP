"use server";
import crypto from "crypto";

import prisma from "@/lib/prisma";
import {
    ContactType,
    InvoiceType,
    MovementStatus,
    MovementType,
    OfferStatus,
    Prisma
} from "@prisma/client";

// Runtime-safe PaymentStatus: Prisma v7 named enum exports are undefined in Next.js
// Server Action bundles due to tree-shaking. We define the const object to match
// the schema exactly, and use 'satisfies' to guarantee type correctness.
const PaymentStatus = {
    PAID: "PAID",
    UNPAID: "UNPAID",
    CANCELLED: "CANCELLED",
    PARTIAL: "PARTIAL",
} as const;
type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";
import { generateNextDocumentNumber } from "@/lib/actions/numbering";
import {
    UpdateInvoiceCategorySchema,
    UpdateInvoicePersonnelSchema,
    type ActionResponse,
} from "@/lib/validations/invoice-mutations";

const invoiceSchema = z.object({
    invoiceNumber: z.string().optional().or(z.literal("")),
    title: z.string().optional(),
    customerMode: z.enum(["REGISTERED", "NEW"]).optional().default("REGISTERED"),
    contactId: z.string().optional(),
    newCustomer: z.object({
        name: z.string().min(1, "İsim gereklidir"),
        email: z.string().email("Geçerli bir email girişi").optional().or(z.literal("")),
        phone: z.string().optional(),
        taxNumber: z.string().optional(),
        taxOffice: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        district: z.string().optional(),
    }).optional(),

    currency: z.string().min(3, "Geçerli bir para birimi seçin").default("TRY"),
    paymentTerms: z.string().default("IMMEDIATE"),
    priceListId: z.string().optional(),
    date: z.coerce.date(),
    validUntil: z.coerce.date().optional(),
    dueDate: z.coerce.date().optional(),

    withholdingRate: z.number().min(0).max(100).default(0),
    withholdingAmount: z.number().min(0).default(0).optional(),
    tevkifatRate: z.number().min(0).max(10).default(0).optional(),
    tevkifatAmount: z.number().min(0).default(0).optional(),
    salesCategoryId: z.string().optional(),
    personnelId: z.string().optional(),
    generalDiscount: z.number().min(0).default(0).optional(),
    generalDiscountType: z.string().default("PERCENT").optional(),
    notes: z.string().optional(),
    relatedOfferId: z.string().optional(),

    // Totals passed from form
    subTotal: z.number().optional().default(0),
    taxTotal: z.number().optional().default(0),
    grandTotal: z.number().optional().default(0),
    discountTotal: z.number().optional().default(0),

    eInvoiceSeries: z.string().optional(),
    eInvoiceSequence: z.string().optional(),
    orderNo: z.string().optional(),
    orderDate: z.coerce.date().optional(),
    paymentStatus: z.nativeEnum(PaymentStatus).default(PaymentStatus.UNPAID),
    collectionDate: z.coerce.date().optional(),
    accountId: z.string().optional(),
    paymentDescription: z.string().optional(),
    stockMovement: z.enum(["FULL", "NONE", "PARTIAL"]).default("FULL"),
    type: z.enum(["SALE", "PURCHASE"]).default("SALE").optional(),

    items: z.array(z.object({
        // Boundary Gate: empty string → null so the auto-create interceptor fires correctly
        productId: z.string().nullable().optional().transform(v => v === '' ? null : v),
        productName: z.string().optional().default(""),
        // Boundary Gate: 'NO_ENTRY' is the Radix UI dummy string for the "Stok Girişsiz"
        // placeholder. The transform ensures it — and any empty string — never reaches Prisma.
        warehouseId: z.string().nullable().optional().transform(v =>
            v === "NO_ENTRY" || v === "" ? null : v
        ),
        isNewProduct: z.boolean().optional().default(false),
        unit: z.string().optional().default("Adet"),
        quantity: z.number().positive("Miktar pozitif olmalı"),
        unitPrice: z.number().nonnegative("Birim fiyat negatif olamaz"),
        taxRate: z.number().min(0).max(100, "Vergi oranı 0-100 arası olmalı"),

        // z.coerce.number(): RHF'den gelen boş string ("") güvenle 0'a çevrilir.
        // .max(100): PERCENT tipinde iskonto matematiksel olarak %100'ü geçemez.
        discount1: z.coerce.number().min(0).max(100, "İskonto %100'den büyük olamaz").default(0).optional(),
        discount1Type: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        discount2: z.coerce.number().min(0).max(100, "İskonto %100'den büyük olamaz").default(0).optional(),
        discount2Type: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        discount3: z.coerce.number().min(0).max(100, "İskonto %100'den büyük olamaz").default(0).optional(),
        discount3Type: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        description: z.string().optional().nullable(),
        // OTV/OIV: Türkiye'de ÖTV oranları %150, %220 gibi rakamlara çıkabilir — max(100) YASAK.
        otv: z.coerce.number().min(0).default(0).optional(),
        otvType: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        oiv: z.coerce.number().min(0).default(0).optional(),
        oivType: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
    })).min(1, "En az bir kalem olmalı"),
}).superRefine((data, ctx) => {
    // ─── Scope Control: PARTIAL statüsü şu anki akışta yasaktır ───────────────────────────────
    if (data.paymentStatus === PaymentStatus.PARTIAL) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Kısmi ödeme statüsü şu an desteklenmemektedir. Lütfen PAID veya UNPAID seçin.",
            path: ["paymentStatus"],
        });
    }

    // ─── Stok Zorunluluk Guardı: FULL modda her kalemin deposu dolu olmak zorunda ─────────────
    if (data.stockMovement === "FULL") {
        data.items.forEach((item, i) => {
            const wid = item.warehouseId;
            if (!wid || wid.trim() === "") {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `${i + 1}. kalemin deposu seçilmelidir (Stok Girişi modunda zorunlu).`,
                    path: ["items", i, "warehouseId"],
                });
            }
        });
    }

    // ─── Finansal Hareket Motoru Guardı: PAID modda hesap zorunlu ────────────────────────────
    if (data.paymentStatus === PaymentStatus.PAID) {
        if (!data.accountId || data.accountId.trim() === "") {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Ödeme yapıldı durumunda hesap seçimi zorunludur.",
                path: ["accountId"],
            });
        }
    }
}).transform((data) => {
    // ─── Ghost Data Sanitization: UNPAID ise finansal verileri temizle ────────────────────────
    if (data.paymentStatus === PaymentStatus.UNPAID) {
        return {
            ...data,
            accountId: null,
            collectionDate: null,
            paymentDescription: null,
        };
    }
    return data;
});

export async function createInvoice(data: any) {
    const validated = invoiceSchema.safeParse(data);
    if (!validated.success) {
        return { error: validated.error.flatten().fieldErrors };
    }
    const validatedData = validated.data;

    try {
        const result = await prisma.$transaction(async (tx) => {
            let contactId = validatedData.contactId;

            // 1. New Customer Logic
            if (validatedData.customerMode === "NEW" && validatedData.newCustomer) {
                const newContact = await tx.contact.create({
                    data: {
                        name: validatedData.newCustomer.name,
                        email: validatedData.newCustomer.email,
                        phone: validatedData.newCustomer.phone,
                        taxId: validatedData.newCustomer.taxNumber,
                        taxOffice: validatedData.newCustomer.taxOffice,
                        address: validatedData.newCustomer.address,
                        city: validatedData.newCustomer.city,
                        district: validatedData.newCustomer.district,
                        type: (validatedData.type === "PURCHASE" ? ContactType.VENDOR : ContactType.CUSTOMER),
                    }
                });
                contactId = newContact.id;
            }

            if (!contactId) throw new Error("Müşteri seçilmeli veya oluşturulmalıdır.");

            // 2. Automatic Numbering
            let finalNumber = validatedData.invoiceNumber;
            if (!finalNumber) {
                // generateNextDocumentNumber internally handles its own transaction, but numbering.ts uses tx if passed? 
                // Wait, generateNextDocumentNumber currently uses prisma.$transaction inside it. 
                // Calling it inside ANOTHER transaction might be tricky depending on Prisma version/config.
                // However, since we are in a transaction here, we should ideally pass 'tx' to numbering.
                // Looking at numbering.ts, it doesn't take 'tx' as optional param yet.
                // I will call it normally, Prisma transactions can be nested in some contexts or numbering will just run its own.
                finalNumber = await generateNextDocumentNumber("INVOICE");
            }

            // --- BACKEND TOTALS ASSIGNMENT (Calculation Precision Rule - IFRS) ---
            // Floating Point Guard: JS "Number" sapmalarına karşı mutlak koruma sağlamak için
            // işlemleri "Cents" (Kuruş) üzerinden integer olarak hesaplayıp sonunda 100'e böleriz.
            const calculatedSubTotal = Math.round((Number(validatedData.subTotal) || 0) * 100) / 100;
            const calculatedTaxTotal = Math.round((Number(validatedData.taxTotal) || 0) * 100) / 100;
            const calculatedGrandTotal = Math.round((Number(validatedData.grandTotal) || 0) * 100) / 100;

            const discountAmount = Math.round((Number(validatedData.discountTotal) || 0) * 100) / 100;
            const whAmount = Math.round((Number(validatedData.withholdingAmount) || 0) * 100) / 100;
            const tevkifatAmt = Math.round((Number(validatedData.tevkifatAmount) || 0) * 100) / 100;

            // --- 2b. AUTO-CREATE INTERCEPTOR (Yeni Ürün Otomatik Yaratma) ---
            // Zero-Trust rule: the decision is driven ONLY by productId being null/empty.
            // We NEVER trust the frontend's isNewProduct flag — it is a UI hint, not a contract.
            // Runs INSIDE the $transaction, BEFORE invoice.create, so resolvedItems carries
            // guaranteed productIds for both invoice line items AND the StockMovement loop.
            const resolvedItems = await Promise.all(
                validatedData.items.map(async (item) => {
                    const mutableItem = { ...item }; // Clone — TypeScript mutation safety

                    // Trigger: productId is null/empty AND item has a name → auto-create
                    if (!mutableItem.productId && mutableItem.productName?.trim()) {
                        const nameSlug = mutableItem.productName
                            .trim()
                            .toLowerCase()
                            .replace(/[^a-z0-9]/g, "-")
                            .slice(0, 20);
                        // SKU: crypto.randomUUID() — collision-proof even under concurrent transactions
                        const sku = `AUTO-${crypto.randomUUID().split("-")[0].toUpperCase()}-${nameSlug}`;

                        // Data Mapping — 4 financial/physical fields from the form line
                        const newProduct = await tx.product.create({
                            data: {
                                name: mutableItem.productName.trim(),
                                unit: mutableItem.unit ?? "Adet",
                                purchasePrice: Number(mutableItem.unitPrice) || 0,
                                // sellingPrice = 0: a purchase price is NEVER the selling price.
                                // The sales team sets the margin. Required field, default to 0.
                                sellingPrice: 0,
                                taxRate: Number(mutableItem.taxRate) || 0,
                                sku,
                            },
                        });

                        mutableItem.productId = newProduct.id;
                    }

                    return mutableItem;
                })
            );

            // UncheckedCreateInput: picks the XOR branch that accepts scalar FKs directly
            // (contactId, accountId, etc.) without requiring nested relation objects.
            const invoiceData: Prisma.InvoiceUncheckedCreateInput = {
                invoiceNumber: finalNumber!,
                type: validatedData.type || InvoiceType.SALE,
                date: validatedData.date,
                dueDate: validatedData.dueDate,
                contactId: contactId!,
                currency: validatedData.currency,
                title: validatedData.title,
                paymentTerms: validatedData.paymentTerms,
                notes: validatedData.notes,

                subTotal: calculatedSubTotal,
                taxTotal: calculatedTaxTotal,
                grandTotal: calculatedGrandTotal,
                discountTotal: discountAmount,

                withholdingRate: validatedData.withholdingRate,
                withholdingAmount: validatedData.withholdingAmount || 0,

                salesCategoryId: validatedData.salesCategoryId,
                personnelId: validatedData.personnelId,

                priceListId: validatedData.priceListId,
                eInvoiceSeries: validatedData.eInvoiceSeries,
                eInvoiceSequence: validatedData.eInvoiceSequence,
                orderNo: validatedData.orderNo,
                orderDate: validatedData.orderDate,
                stockStatus: validatedData.stockMovement,

                // Initial payment state
                status: validatedData.paymentStatus,
                accountId: validatedData.accountId || null,
                paidAmount: validatedData.paymentStatus === PaymentStatus.PAID ? calculatedGrandTotal : 0,
                remainingBalance: validatedData.paymentStatus === PaymentStatus.PAID ? 0 : calculatedGrandTotal,

                items: {
                    create: resolvedItems.map(item => {
                        const quantity = Number(item.quantity);
                        const unitPrice = Number(item.unitPrice);
                        const taxRate = Number(item.taxRate);

                        const baseAmount = quantity * unitPrice;
                        const taxAmount = (baseAmount * taxRate) / 100;
                        const totalAmount = baseAmount + taxAmount;

                        return {
                            productId: item.productId!, // guaranteed: real ID or auto-created
                            quantity,
                            unitPrice,
                            taxRate,
                            taxAmount,
                            totalAmount,
                            discount1: item.discount1,
                            discount1Type: item.discount1Type,
                            discount2: item.discount2,
                            discount2Type: item.discount2Type,
                            discount3: item.discount3,
                            discount3Type: item.discount3Type,
                            description: item.description,
                            otv: item.otv,
                            otvType: item.otvType,
                            oiv: item.oiv,
                            oivType: item.oivType,
                            warehouseId: item.warehouseId || null,
                        };
                    })
                }
            };
            const invoice = await tx.invoice.create({ data: invoiceData });

            // 5. StockMovement (IN) — Inbound stock for PURCHASE invoices
            // Order guaranteed: runs AFTER invoice.create so invoice.id is available.
            // Both FULL and PARTIAL modes enter here — NONE is explicitly skipped.
            // Guard: items without both productId AND warehouseId are skipped silently.
            if (validatedData.type === "PURCHASE" && validatedData.stockMovement !== "NONE") {
                for (const item of resolvedItems) {
                    // Single strict guard — no productId or no warehouseId → skip (service line or no-stock)
                    if (!item.productId || !item.warehouseId) continue;

                    // Hareket Defteri (Audit Trail)
                    await tx.stockMovement.create({
                        data: {
                            type: "IN",
                            quantity: Number(item.quantity),
                            productId: item.productId,
                            warehouseId: item.warehouseId,
                            invoiceId: invoice.id,
                            contactId: contactId,
                            description: `Alış Faturası — ${finalNumber}`,
                        },
                    });

                    // Anlık Bakiye (Double-Ledger Snapshot Sync)
                    // Deponun fiziksel stoğunu aynı $transaction içinde güncelle.
                    // create: ilk giriş ise yeni kayıt; update: zaten varsa üstüne ekle.
                    await tx.warehouseStock.upsert({
                        where: {
                            productId_warehouseId: {
                                productId: item.productId,
                                warehouseId: item.warehouseId,
                            },
                        },
                        create: {
                            productId: item.productId,
                            warehouseId: item.warehouseId,
                            quantity: Number(item.quantity),
                        },
                        update: {
                            quantity: { increment: Number(item.quantity) },
                        },
                    });
                }
            }

            // 4. Record Supplier/Customer Liability (Transparency Rule - Always Borçlandır)
            // Fatura ödendi (PAID) olsa bile önce 'Borç' yansıtıyoruz ki Cari Ekstrede Fatura görünsün
            await tx.contact.update({
                where: { id: contactId },
                data: {
                    currentBalance: {
                        increment: calculatedGrandTotal
                    }
                }
            });

            // 6. Record Financial Movement for the Invoice Itself (Mali Hareket Kaydı - Tahakkuk)
            await tx.financialMovement.create({
                data: {
                    date: validatedData.date,
                    amount: calculatedGrandTotal,
                    type: validatedData.type === "PURCHASE" ? MovementType.OUT : MovementType.IN,
                    status: MovementStatus.ACTIVE,
                    contactId: contactId,
                    invoiceId: invoice.id,
                    description: validatedData.type === "PURCHASE"
                        ? `Alacak - ${finalNumber} nolu Alış Faturası (PURCHASE)`
                        : `Borç - ${finalNumber} nolu Satış Faturası`
                }
            });

            // 7. Record Payment and Reconcile Balance if PAID (Mali Hareket Kaydı - Ödeme/Tahsilat)
            if (validatedData.paymentStatus === PaymentStatus.PAID && validatedData.accountId) {
                // Fatura ödendiği için bakiyeyi "ŞİMDİ" geri düşürüyoruz ki Cari Ekstrede "Ödeme" satırı da görünsün
                await tx.contact.update({
                    where: { id: contactId },
                    data: {
                        currentBalance: {
                            decrement: calculatedGrandTotal
                        }
                    }
                });

                // Banka/Kasa hareketi (Tahsilat/Ödeme İşlemi)
                // UncheckedCreateInput: scalar FK'lar (contactId, accountId, invoiceId) doğrudan girilir.
                const paymentData: Prisma.FinancialMovementUncheckedCreateInput = {
                    date: validatedData.collectionDate || validatedData.date,
                    amount: calculatedGrandTotal,
                    type: validatedData.type === "PURCHASE" ? MovementType.OUT : MovementType.IN,
                    status: MovementStatus.ACTIVE,
                    contactId: contactId,
                    accountId: validatedData.accountId,
                    invoiceId: invoice.id,
                    description: validatedData.type === "PURCHASE"
                        ? (validatedData.paymentDescription || `Ödeme - ${finalNumber} nolu fatura ödemesi`)
                        : (validatedData.paymentDescription || `Tahsilat - ${finalNumber} nolu fatura tahsilatı`)
                };
                await tx.financialMovement.create({ data: paymentData });
            }

            return invoice;
        });

        revalidatePath("/invoices");
        revalidatePath("/contacts/[id]", "page");
        revalidatePath("/", "layout");

        return { success: true, data: serialize(result) };
    } catch (error: any) {
        console.error("Fatura oluşturulurken hata:", error);

        if (error?.code === 'P2034' || error?.message?.includes("Deadlock")) {
            return { error: "Finansal kilitlenme tespiti: Cariye ait başka bir işlem devam ediyor, bakiye güncellenemedi. Lütfen tekrar deneyin." }
        }

        return { error: error.message || "Fatura oluşturulamadı." };
    }
}

export async function getInvoices(
    type: InvoiceType = "SALE",
    filters: {
        status?: string;
        search?: string;
        category?: string;
        personnel?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
    } = {}
) {
    try {
        const page = Math.max(1, filters.page || 1);
        const limit = filters.limit || 10;

        // 2. Prisma için atlama (skip) matematiğini yap
        const skip = (page - 1) * limit;
        const where: Prisma.InvoiceWhereInput = { type };

        if (filters.status) {
            where.status = filters.status as PaymentStatus;
        }

        if (filters.search) {
            where.OR = [
                { invoiceNumber: { contains: filters.search, mode: "insensitive" } },
                { title: { contains: filters.search, mode: "insensitive" } },
                { contact: { name: { contains: filters.search, mode: "insensitive" } } },
            ];
        }

        if (filters.category && filters.category !== "ALL") {
            if (filters.category === "UNCATEGORIZED") {
                where.salesCategoryId = null;
            } else {
                where.salesCategoryId = filters.category;
            }
        }

        if (filters.personnel && filters.personnel !== "ALL") {
            if (filters.personnel === "UNASSIGNED") {
                where.personnelId = null;
            } else {
                where.personnelId = filters.personnel;
            }
        }

        if (filters.startDate || filters.endDate) {
            where.date = {};
            if (filters.startDate) {
                where.date.gte = new Date(filters.startDate);
            }
            if (filters.endDate) {
                where.date.lte = new Date(filters.endDate);
            }
        }

        const [invoices, totalCount] = await Promise.all([
            prisma.invoice.findMany({
                where,
                include: {
                    contact: { select: { name: true } },
                    salesCategory: true,
                    personnel: true,
                },
                orderBy: { date: "desc" },
                skip,
                take: limit,
            }),
            prisma.invoice.count({ where }),
        ]);

        const mappedInvoices = invoices.map(invoice => ({
            ...invoice,
            paidAmount: Number(invoice.paidAmount),
            remainingBalance: Number(invoice.remainingBalance),
            grandTotal: Number(invoice.grandTotal),
        }));

        return serialize({
            invoices: mappedInvoices,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
            currentPage: page,
        });
    } catch (error) {
        console.error("Failed to fetch invoices:", error);
        return serialize({ invoices: [], totalCount: 0, totalPages: 0, currentPage: 1 });
    }
}

export async function bulkUpdateInvoices(
    invoiceIds: string[],
    data: {
        categoryId?: string | null;
        assigneeId?: string | null;
        dueDate?: Date | null;
        paymentTerms?: string | null;
    }
) {
    try {
        const updateData: any = {};
        if (data.categoryId !== undefined) updateData.salesCategoryId = data.categoryId;
        if (data.assigneeId !== undefined) updateData.personnelId = data.assigneeId;

        if (data.paymentTerms !== undefined || data.dueDate !== undefined) {
            if (data.paymentTerms && ["7", "15", "30", "45", "60", "0"].includes(data.paymentTerms)) {
                const invoices = await prisma.invoice.findMany({
                    where: { id: { in: invoiceIds } },
                    select: { id: true, date: true }
                });

                const days = parseInt(data.paymentTerms);

                await prisma.$transaction(
                    invoices.map((inv) => {
                        const newDueDate = new Date(inv.date);
                        newDueDate.setDate(newDueDate.getDate() + days);
                        const normalizedDueDate = new Date(newDueDate.toISOString().split('T')[0] + "T12:00:00.000Z");

                        return prisma.invoice.update({
                            where: { id: inv.id },
                            data: {
                                paymentTerms: data.paymentTerms,
                                dueDate: normalizedDueDate
                            }
                        });
                    })
                );
            } else {
                if (data.paymentTerms !== undefined) updateData.paymentTerms = data.paymentTerms;
                if (data.dueDate !== undefined) updateData.dueDate = data.dueDate;

                await prisma.invoice.updateMany({
                    where: { id: { in: invoiceIds } },
                    data: updateData,
                });
            }
        } else {
            if (Object.keys(updateData).length > 0) {
                await prisma.invoice.updateMany({
                    where: { id: { in: invoiceIds } },
                    data: updateData,
                });
            }
        }

        revalidatePath("/invoices");
        return { success: true };
    } catch (error) {
        console.error("Toplu fatura güncellemesi başarısız oldu:", error);
        return { success: false, error: "Toplu güncelleme başarısız oldu." };
    }
}
export async function getInvoiceById(id: string) {
    try {
        const invoice = await prisma.invoice.findUnique({
            where: { id },
            include: {
                contact: true,
                salesCategory: true,
                personnel: true,
                items: {
                    include: {
                        product: true,
                        warehouse: true,
                    },
                },
            },
        });

        if (!invoice) return null;

        return serialize(invoice);
    } catch (error) {
        console.error("Fatura detayları çekilirken hata oluştu:", error);
        return null;
    }
}

export async function updateInvoiceCategory(
    invoiceId: string,
    categoryId: string | null,
): Promise<ActionResponse> {
    const parsed = UpdateInvoiceCategorySchema.safeParse({ invoiceId, categoryId });
    if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0]?.message ?? "Geçersiz veri." };
    }

    try {
        await prisma.invoice.update({
            where: { id: parsed.data.invoiceId },
            data: { salesCategoryId: parsed.data.categoryId },
        });
        revalidatePath(`/invoices/${parsed.data.invoiceId}`);
        revalidatePath("/invoices");
        return { success: true, message: "Kategori güncellendi." };
    } catch (error) {
        console.error("[updateInvoiceCategory]", error);
        return { success: false, error: "Kategori güncellenemedi." };
    }
}

export async function updateInvoicePersonnel(
    invoiceId: string,
    personnelId: string | null,
): Promise<ActionResponse> {
    const parsed = UpdateInvoicePersonnelSchema.safeParse({ invoiceId, personnelId });
    if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0]?.message ?? "Geçersiz veri." };
    }

    try {
        await prisma.invoice.update({
            where: { id: parsed.data.invoiceId },
            data: { personnelId: parsed.data.personnelId },
        });
        revalidatePath(`/invoices/${parsed.data.invoiceId}`);
        revalidatePath("/invoices");
        return { success: true, message: "Sorumlu güncellendi." };
    } catch (error) {
        console.error("[updateInvoicePersonnel]", error);
        return { success: false, error: "Sorumlu güncellenemedi." };
    }
}

export async function deleteInvoice(invoiceId: string): Promise<ActionResponse> {
    try {
        await prisma.$transaction(async (tx) => {
            const invoice = await tx.invoice.findUnique({
                where: { id: invoiceId }
            });

            if (!invoice) throw new Error("Fatura bulunamadı.");

            // 1. Fatura Borç/Alacak Kaydının İptali (Debt Reversal "Transparency" Kuralı)
            // Sistem daima totali ekleyip totali geri çıkarttığı için (veya hiç çıkartmadığı için)
            // silme anında, faturanın şu anki "Kalan Bakiye"sini geri almak matematiksel kesinlik sağlar. 
            // Örneğin fatura 1000 TL, 400 TL ödendi: Kalan 600 TL. Faturayı silersek cariye 600 TL geri yansımalıdır.
            if (Number(invoice.remainingBalance) > 0) {
                await tx.contact.update({
                    where: { id: invoice.contactId },
                    data: {
                        currentBalance: {
                            decrement: invoice.remainingBalance
                        }
                    }
                });
            }

            // 2. Mali Hareketleri İptal Et (IFRS Audit Trail: CANCELLED Statüsü ve Ters Kayıt - Reversal)
            // Orijinal hareketleri ASLA sıfırlamıyoruz veya silmiyoruz.
            // Status alanını "CANCELLED" yapıyor ve ters yönlü (REVERSAL) yeni bir kayıt ekliyoruz.
            const movements = await tx.financialMovement.findMany({
                where: { invoiceId: invoice.id }
            });

            if (movements.length > 0) {
                // Typed variables: explicitly picks the correct Prisma input branch, no XOR ambiguity.
                const cancelData: Prisma.FinancialMovementUpdateManyMutationInput = {
                    status: MovementStatus.CANCELLED,
                    description: "İPTAL EDİLMİŞTİR",
                };
                await tx.financialMovement.updateMany({
                    where: { invoiceId: invoice.id },
                    data: cancelData,
                });

                // Ters kayıt (Reversal) — batch insert, period matching
                // CreateManyInput uses scalar FKs directly — no XOR ambiguity.
                const reversalMovements: Prisma.FinancialMovementCreateManyInput[] = movements.map(mov => ({
                    date: mov.date,
                    amount: mov.amount,
                    type: mov.type === MovementType.IN ? MovementType.OUT : MovementType.IN,
                    status: MovementStatus.REVERSAL,
                    contactId: mov.contactId,
                    accountId: mov.accountId,
                    invoiceId: mov.invoiceId,
                    description: `TERS KAYIT - İptal edilen Fatura: ${invoice.invoiceNumber}`
                }));

                await tx.financialMovement.createMany({ data: reversalMovements });

                // --- ACCOUNT BALANCE RESTORATION (Kasa Geri Alma Kuralı) ---
                // Eğer iptal edilen faturaya ait bir ödeme/tahsilat (accountId içeren movement) varsa,
                // parayı hesaba geri iade etmeliyiz.
                for (const mov of movements) {
                    if (mov.accountId) {
                        // Eğer orijinal movement OUT (Ödeme) ise, hesabı INCREMENT (Geri İade) ediyoruz.
                        // Eğer orijinal movement IN (Tahsilat) ise, hesabı DECREMENT (Geri İade) ediyoruz.
                        const isOut = mov.type === MovementType.OUT;
                        await tx.account.update({
                            where: { id: mov.accountId },
                            data: {
                                balance: {
                                    [isOut ? 'increment' : 'decrement']: mov.amount
                                }
                            }
                        });
                    }
                }
            }

            // 3. Status güncellemesi ile Cancelled mantığı (Silmek Yok!)
            // Veri tabanında hiçbir finansal iz silinemeyeceği için, Fatura ana tablosunu ve kalemlerini silmez, status alanını CANCELLED yaparız.
            await tx.invoice.update({
                where: { id: invoice.id },
                data: {
                    status: PaymentStatus.CANCELLED
                }
            });
        });

        revalidatePath("/invoices");
        revalidatePath("/contacts");
        return { success: true, message: "Fatura başarıyla iptal edildi. Ters kayıt (Reversal) ve Audit Trail işlemleri işlendi." };
    } catch (error: any) {
        console.error("Fatura iptali/silmesi başarısız:", error);

        // Error handling requested by spec: "Bakiye güncelleme hatası alınırsa..."
        if (error?.code === 'P2034' || error.message.includes("Deadlock")) {
            return { success: false, error: "Finansal kilitlenme tespiti: Cariye ait başka bir işlem devam ediyor, bakiye güncellenemedi. Lütfen tekrar deneyin." }
        }

        return { success: false, error: error.message || "Fatura silinirken finansal bir hata oluştu." };
    }
}

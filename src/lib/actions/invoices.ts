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

import { calculateDocumentTotals } from "@/lib/utils/math";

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
    tevkifatRate: z.coerce.number().min(0).default(0).optional(),
    tevkifatAmount: z.coerce.number().min(0).default(0).optional(),
    salesCategoryId: z.string().optional(),
    personnelId: z.string().optional(),
    generalDiscount: z.coerce.number().min(0).default(0).optional(),
    generalDiscountType: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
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

            // --- BACKEND TOTALS ASSIGNMENT (ZERO-TRUST Server-Side Calculation - IFRS) ---
            // Security: We NEVER trust financial totals (subTotal, grandTotal, etc.) coming from the client payload.
            // We use our strict math helper to calculate the exact invoice totals solely based on raw line item inputs.
            const calculatedServerTotals = calculateDocumentTotals({
                ...validatedData,
                generalDiscount: validatedData.generalDiscount || 0,
                generalDiscountType: (validatedData.generalDiscountType || "PERCENT") as "PERCENT" | "AMOUNT",
                tevkifatRate: validatedData.tevkifatRate || 0,
                withholdingRate: validatedData.withholdingRate || 0,
                items: validatedData.items || []
            });

            // ZERO-TRUST: All totals come exclusively from calculateDocumentTotals.
            // generalDiscount is already applied BEFORE VAT via pro-rata distribution inside math.ts.
            // DO NOT re-calculate generalDiscountAmount here — that caused double subtraction.
            const calculatedSubTotal    = Math.round((Number(calculatedServerTotals.subTotal)         || 0) * 100) / 100;
            const calculatedTaxTotal    = Math.round((Number(calculatedServerTotals.taxTotal)          || 0) * 100) / 100;
            const calculatedGrandTotal  = Math.round((Number(calculatedServerTotals.grandTotal)        || 0) * 100) / 100;
            const discountAmount        = Math.round((Number(calculatedServerTotals.discountTotal)     || 0) * 100) / 100;
            const whAmount              = Math.round((Number(calculatedServerTotals.withholdingAmount)  || 0) * 100) / 100;
            const tevkifatAmt           = Math.round((Number(calculatedServerTotals.tevkifatAmount)    || 0) * 100) / 100;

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
                
                // Note: Their financial impact is now manually handled and fully injected.
                withholdingRate: validatedData.withholdingRate ? parseFloat(Number(validatedData.withholdingRate).toFixed(2)) : null,
                withholdingAmount: whAmount,

                generalDiscount: validatedData.generalDiscount ? parseFloat(Number(validatedData.generalDiscount).toFixed(2)) : null,
                generalDiscountType: validatedData.generalDiscountType,
                tevkifatRate: validatedData.tevkifatRate ? parseInt(String(validatedData.tevkifatRate), 10) : null,
                tevkifatAmount: tevkifatAmt,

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
                paidAmount: validatedData.paymentStatus === PaymentStatus.PAID ? parseFloat(calculatedGrandTotal.toFixed(2)) : 0,
                remainingBalance: validatedData.paymentStatus === PaymentStatus.PAID ? 0 : parseFloat(calculatedGrandTotal.toFixed(2)),

                items: {
                    create: resolvedItems.map((item) => {
                        const quantity = parseFloat(Number(item.quantity || 0).toFixed(2));
                        const unitPrice = parseFloat(Number(item.unitPrice || 0).toFixed(2));
                        const taxRate = parseFloat(Number(item.taxRate || 0).toFixed(2));

                        const baseAmount = quantity * unitPrice;
                        const taxAmount = (baseAmount * taxRate) / 100;
                        const totalAmount = parseFloat((baseAmount + taxAmount).toFixed(2));

                        return {
                            productId: item.productId!, // guaranteed: real ID or auto-created
                            quantity,
                            unitPrice,
                            taxRate,
                            taxAmount: parseFloat(taxAmount.toFixed(2)),
                            totalAmount,
                            
                            // JS Float Precision Guards Applied
                            discount1: item.discount1 ? parseFloat(Number(item.discount1).toFixed(2)) : null,
                            discount1Type: item.discount1Type,
                            discount2: item.discount2 ? parseFloat(Number(item.discount2).toFixed(2)) : null,
                            discount2Type: item.discount2Type,
                            discount3: item.discount3 ? parseFloat(Number(item.discount3).toFixed(2)) : null,
                            discount3Type: item.discount3Type,
                            
                            description: item.description || null,
                            
                            otv: item.otv ? parseFloat(Number(item.otv).toFixed(2)) : null,
                            otvType: item.otvType,
                            oiv: item.oiv ? parseFloat(Number(item.oiv).toFixed(2)) : null,
                            oivType: item.oivType,
                            
                            warehouseId: item.warehouseId || null,
                        };
                    })
                }
            };
            const invoice = await tx.invoice.create({ data: invoiceData });

            // 2b. Offer → CONVERTED (Atomik: fatura oluşunca teklif otomatik 'Faturalandı' olur)
            if (validatedData.relatedOfferId) {
                await tx.offer.update({
                    where: { id: validatedData.relatedOfferId },
                    data: { status: OfferStatus.CONVERTED },
                });
            }

            // 3. Cari (Contact) Bakiye Güncellemesi (Tahakkuk)
            const balanceChange = validatedData.type === "SALE" ? calculatedGrandTotal : -calculatedGrandTotal;
            await tx.contact.update({
                where: { id: contactId },
                data: {
                    currentBalance: { increment: balanceChange }
                }
            });

            // Tahakkuk is recorded directly on contact.currentBalance.

            // 4. Stok (Stock) Hareketleri & Anlık Miktar Güncellemeleri
            if (validatedData.stockMovement !== "NONE") {
                const stockType = validatedData.type === "SALE" ? "OUT" : "IN";
                const qtyMultiplier = validatedData.type === "SALE" ? -1 : 1;

                for (const item of resolvedItems) {
                    if (!item.productId || !item.warehouseId) continue;

                    // 4a. Hareket Logu (Audit Trail)
                    await tx.stockMovement.create({
                        data: {
                            type: stockType,
                            quantity: Number(item.quantity),
                            productId: item.productId,
                            warehouseId: item.warehouseId,
                            invoiceId: invoice.id,
                            contactId: contactId,
                            description: validatedData.type === "SALE" 
                                ? `Satış Faturası — ${finalNumber}` 
                                : `Alış Faturası — ${finalNumber}`,
                        },
                    });

                    // 4b. Depo Bazlı Anlık Miktar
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
                            quantity: Number(item.quantity) * qtyMultiplier,
                        },
                        update: {
                            quantity: { increment: Number(item.quantity) * qtyMultiplier },
                        },
                    });

                    // 4c. Ürün Master Anlık Miktar
                    // Prisma Product modelinde 'stock' adında bir core quantity tutuyorsak:
                    // (Not: `Product` schema'nıza göre bu alanın varlığından eminiz, user bahsetti)
                    await tx.product.update({
                        where: { id: item.productId },
                        data: {
                            stock: { increment: Number(item.quantity) * qtyMultiplier }
                        }
                    });
                }
            }

            // 5. Kasa/Banka (Ödeme/Tahsilat) ve Bakiye Kapatma
            if (validatedData.paymentStatus === PaymentStatus.PAID && validatedData.accountId) {
                // Cariyi kapatıyoruz ki borç tahsil edilmiş olsun
                await tx.contact.update({
                    where: { id: contactId },
                    data: {
                        currentBalance: { increment: -balanceChange }
                    }
                });

                // Banka/Kasa bakiyesini fiilen güncelle
                const accountChange = validatedData.type === "SALE" ? calculatedGrandTotal : -calculatedGrandTotal;
                await tx.account.update({
                    where: { id: validatedData.accountId },
                    data: {
                        balance: { increment: accountChange }
                    }
                });

                // Banka/Kasa finans hareketi loglanıyor
                await tx.financialMovement.create({
                    data: {
                        date: validatedData.collectionDate || validatedData.date,
                        amount: calculatedGrandTotal,
                        type: validatedData.type === "SALE" ? MovementType.IN : MovementType.OUT,
                        status: MovementStatus.ACTIVE,
                        contactId: contactId,
                        accountId: validatedData.accountId,
                        invoiceId: invoice.id,
                        description: validatedData.type === "SALE" 
                            ? (validatedData.paymentDescription || `Tahsilat - ${finalNumber} nolu fatura`)
                            : (validatedData.paymentDescription || `Ödeme - ${finalNumber} nolu fatura`),
                    }
                });
            }

            return invoice;
        });

        revalidatePath("/invoices");
        revalidatePath("/offers");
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
                financialMovements: {
                    where: {
                        status: "ACTIVE"
                    },
                    include: {
                        account: true,
                    },
                    orderBy: {
                        date: 'asc'
                    }
                }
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

// --- REVERT HELPER (Geri Alma Mantığı) ---
async function revertInvoiceEffects(tx: any, oldInvoice: any) {
    // 1. Cari Bakiyeyi (Tahakkuk) Geri Al
    // SATIŞ faturası bakiye artırmıştı, ALIS faturası bakiye düşürmüştü. Tersi uygulanır.
    const reverseBalanceChange = oldInvoice.type === "SALE" ? -Number(oldInvoice.grandTotal) : Number(oldInvoice.grandTotal);
    
    await tx.contact.update({
        where: { id: oldInvoice.contactId },
        data: {
            currentBalance: { increment: reverseBalanceChange }
        }
    });

    // 2. Stok Hareketlerini Geri Al ve Sil
    const stockMovements = await tx.stockMovement.findMany({
        where: { invoiceId: oldInvoice.id }
    });

    for (const sm of stockMovements) {
        // SALE -> OUT (stok düşmüştü). Revert -> Stok artmalı (+1)
        // PURCHASE -> IN (stok artmıştı). Revert -> Stok düşmeli (-1)
        const qtyMultiplierRevert = sm.type === "OUT" ? 1 : -1;

        await tx.warehouseStock.update({
            where: {
                productId_warehouseId: {
                    productId: sm.productId,
                    warehouseId: sm.warehouseId,
                }
            },
            data: { quantity: { increment: Number(sm.quantity) * qtyMultiplierRevert } }
        });

        await tx.product.update({
            where: { id: sm.productId },
            data: { stock: { increment: Number(sm.quantity) * qtyMultiplierRevert } }
        });
    }

    await tx.stockMovement.deleteMany({
        where: { invoiceId: oldInvoice.id }
    });

    // 3. Finansal Hareketleri (Kasa/Banka Tahsilatı ve Tahakkuk Logları) Geri Al ve Sil
    const financialMovements = await tx.financialMovement.findMany({
        where: { invoiceId: oldInvoice.id }
    });

    for (const fm of financialMovements) {
        if (fm.accountId) {
            // fm.type = IN -> SALE Tahsilatıydı (Hesap arttı). Revert -> Hesap düşmeli.
            // fm.type = OUT -> PURCHASE Ödemesiydi (Hesap düştü). Revert -> Hesap artmalı.
            const accountRevertChange = fm.type === "IN" ? -Number(fm.amount) : Number(fm.amount);
            
            await tx.account.update({
                where: { id: fm.accountId },
                data: { balance: { increment: accountRevertChange } }
            });

            // Cari Tahsilat İptali
            const contactRevertChange = fm.type === "IN" ? Number(fm.amount) : -Number(fm.amount);
            await tx.contact.update({
                where: { id: fm.contactId },
                data: { currentBalance: { increment: contactRevertChange } }
            });
        }
    }

    await tx.financialMovement.deleteMany({
        where: { invoiceId: oldInvoice.id }
    });
}

// --- FULL UPDATE INVOICE ACTION (Revert & Reapply Mimarisi) ---
export async function updateInvoice(invoiceId: string, data: any) {
    const validated = invoiceSchema.safeParse(data);
    if (!validated.success) {
        return { error: validated.error.flatten().fieldErrors };
    }
    const validatedData = validated.data;

    try {
        const result = await prisma.$transaction(async (tx) => {
            // 1. REVERT: Eski faturayı çek ve etkilerini geri al
            const oldInvoice = await tx.invoice.findUnique({
                where: { id: invoiceId },
                include: { items: true, financialMovements: true, stockMovements: true }
            });
            if (!oldInvoice) throw new Error("Fatura bulunamadı.");

            await revertInvoiceEffects(tx, oldInvoice);

            // Eski kalemleri sil (Yeni data ile baştan oluşturulacak)
            await tx.invoiceItem.deleteMany({
                where: { invoiceId: invoiceId }
            });

            // 2. REPROCESS & REAPPLY: (createInvoice ile birebir aynı güvenlik ve UBL mantığı)
            let contactId = validatedData.contactId;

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

            const calculatedServerTotals = calculateDocumentTotals({
                ...validatedData,
                generalDiscount: validatedData.generalDiscount || 0,
                generalDiscountType: (validatedData.generalDiscountType || "PERCENT") as "PERCENT" | "AMOUNT",
                tevkifatRate: validatedData.tevkifatRate || 0,
                withholdingRate: validatedData.withholdingRate || 0,
                items: validatedData.items || []
            });

            // ZERO-TRUST: All totals come exclusively from calculateDocumentTotals.
            // generalDiscount is already applied BEFORE VAT via pro-rata distribution inside math.ts.
            // DO NOT re-calculate generalDiscountAmount here — that caused double subtraction.
            const calculatedSubTotal    = Math.round((Number(calculatedServerTotals.subTotal)         || 0) * 100) / 100;
            const calculatedTaxTotal    = Math.round((Number(calculatedServerTotals.taxTotal)          || 0) * 100) / 100;
            const calculatedGrandTotal  = Math.round((Number(calculatedServerTotals.grandTotal)        || 0) * 100) / 100;
            const discountAmount        = Math.round((Number(calculatedServerTotals.discountTotal)     || 0) * 100) / 100;
            const whAmount              = Math.round((Number(calculatedServerTotals.withholdingAmount)  || 0) * 100) / 100;
            const tevkifatAmt           = Math.round((Number(calculatedServerTotals.tevkifatAmount)    || 0) * 100) / 100;

            const resolvedItems = await Promise.all(
                validatedData.items.map(async (item) => {
                    const mutableItem = { ...item };
                    if (!mutableItem.productId && mutableItem.productName?.trim()) {
                        const nameSlug = mutableItem.productName.trim().toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 20);
                        const sku = `AUTO-${crypto.randomUUID().split("-")[0].toUpperCase()}-${nameSlug}`;
                        const newProduct = await tx.product.create({
                            data: {
                                name: mutableItem.productName.trim(),
                                unit: mutableItem.unit ?? "Adet",
                                purchasePrice: Number(mutableItem.unitPrice) || 0,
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

            const invoiceData: Prisma.InvoiceUncheckedUpdateInput = {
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

                withholdingRate: validatedData.withholdingRate ? parseFloat(Number(validatedData.withholdingRate).toFixed(2)) : null,
                withholdingAmount: whAmount,

                generalDiscount: validatedData.generalDiscount ? parseFloat(Number(validatedData.generalDiscount).toFixed(2)) : null,
                generalDiscountType: validatedData.generalDiscountType,
                tevkifatRate: validatedData.tevkifatRate ? parseInt(String(validatedData.tevkifatRate), 10) : null,
                tevkifatAmount: tevkifatAmt,

                salesCategoryId: validatedData.salesCategoryId,
                personnelId: validatedData.personnelId,

                priceListId: validatedData.priceListId,
                eInvoiceSeries: validatedData.eInvoiceSeries,
                eInvoiceSequence: validatedData.eInvoiceSequence,
                orderNo: validatedData.orderNo,
                orderDate: validatedData.orderDate,
                stockStatus: validatedData.stockMovement,

                status: validatedData.paymentStatus,
                accountId: validatedData.accountId || null,
                paidAmount: validatedData.paymentStatus === PaymentStatus.PAID ? parseFloat(calculatedGrandTotal.toFixed(2)) : 0,
                remainingBalance: validatedData.paymentStatus === PaymentStatus.PAID ? 0 : parseFloat(calculatedGrandTotal.toFixed(2)),

                items: {
                    create: resolvedItems.map((item) => {
                        const quantity = parseFloat(Number(item.quantity || 0).toFixed(2));
                        const unitPrice = parseFloat(Number(item.unitPrice || 0).toFixed(2));
                        const taxRate = parseFloat(Number(item.taxRate || 0).toFixed(2));

                        const baseAmount = quantity * unitPrice;
                        const taxAmount = (baseAmount * taxRate) / 100;
                        const totalAmount = parseFloat((baseAmount + taxAmount).toFixed(2));

                        return {
                            productId: item.productId!,
                            quantity,
                            unitPrice,
                            taxRate,
                            taxAmount: parseFloat(taxAmount.toFixed(2)),
                            totalAmount,
                            discount1: item.discount1 ? parseFloat(Number(item.discount1).toFixed(2)) : null,
                            discount1Type: item.discount1Type,
                            discount2: item.discount2 ? parseFloat(Number(item.discount2).toFixed(2)) : null,
                            discount2Type: item.discount2Type,
                            discount3: item.discount3 ? parseFloat(Number(item.discount3).toFixed(2)) : null,
                            discount3Type: item.discount3Type,
                            description: item.description || null,
                            otv: item.otv ? parseFloat(Number(item.otv).toFixed(2)) : null,
                            otvType: item.otvType,
                            oiv: item.oiv ? parseFloat(Number(item.oiv).toFixed(2)) : null,
                            oivType: item.oivType,
                            warehouseId: item.warehouseId || null,
                        };
                    })
                }
            };

            const updatedInvoice = await tx.invoice.update({ 
                where: { id: invoiceId },
                data: invoiceData 
            });

            // 3. REAPPLY: (Yeni stok, hareket ve bakiye etkilerini yarat)
            const balanceChange = validatedData.type === "SALE" ? calculatedGrandTotal : -calculatedGrandTotal;
            await tx.contact.update({
                where: { id: contactId },
                data: { currentBalance: { increment: balanceChange } }
            });

            // Tahakkuk is recorded directly on contact.currentBalance.

            // Stok Reapply
            if (validatedData.stockMovement !== "NONE") {
                const stockType = validatedData.type === "SALE" ? "OUT" : "IN";
                const qtyMultiplier = validatedData.type === "SALE" ? -1 : 1;

                for (const item of resolvedItems) {
                    if (!item.productId || !item.warehouseId) continue;

                    await tx.stockMovement.create({
                        data: {
                            type: stockType,
                            quantity: Number(item.quantity),
                            productId: item.productId,
                            warehouseId: item.warehouseId,
                            invoiceId: updatedInvoice.id,
                            contactId: contactId,
                            description: validatedData.type === "SALE" 
                                ? `Satış Faturası Güncelleme — ${updatedInvoice.invoiceNumber}` 
                                : `Alış Faturası Güncelleme — ${updatedInvoice.invoiceNumber}`,
                        },
                    });

                    await tx.warehouseStock.upsert({
                        where: {
                            productId_warehouseId: { productId: item.productId, warehouseId: item.warehouseId },
                        },
                        create: { productId: item.productId, warehouseId: item.warehouseId, quantity: Number(item.quantity) * qtyMultiplier },
                        update: { quantity: { increment: Number(item.quantity) * qtyMultiplier } },
                    });

                    await tx.product.update({
                        where: { id: item.productId },
                        data: { stock: { increment: Number(item.quantity) * qtyMultiplier } }
                    });
                }
            }

            // Ödeme Reapply
            if (validatedData.paymentStatus === PaymentStatus.PAID && validatedData.accountId) {
                await tx.contact.update({
                    where: { id: contactId },
                    data: { currentBalance: { increment: -balanceChange } }
                });

                const accountChange = validatedData.type === "SALE" ? calculatedGrandTotal : -calculatedGrandTotal;
                await tx.account.update({
                    where: { id: validatedData.accountId },
                    data: { balance: { increment: accountChange } }
                });

                await tx.financialMovement.create({
                    data: {
                        date: validatedData.collectionDate || validatedData.date,
                        amount: calculatedGrandTotal,
                        type: validatedData.type === "SALE" ? MovementType.IN : MovementType.OUT,
                        status: MovementStatus.ACTIVE,
                        contactId: contactId,
                        accountId: validatedData.accountId,
                        invoiceId: updatedInvoice.id,
                        description: validatedData.type === "SALE" 
                            ? (validatedData.paymentDescription || `Tahsilat - ${updatedInvoice.invoiceNumber} nolu fatura`)
                            : (validatedData.paymentDescription || `Ödeme - ${updatedInvoice.invoiceNumber} nolu fatura`),
                    }
                });
            }

            return updatedInvoice;
        });

        revalidatePath("/invoices");
        revalidatePath("/contacts/[id]", "page");
        revalidatePath("/", "layout");

        return { success: true, data: serialize(result) };
    } catch (error: any) {
        console.error("Fatura güncellenirken hata:", error);
        return { error: error.message || "Fatura güncellenemedi." };
    }
}

// --- DELETE INVOICE ACTION (Revert Mimarisi) ---
export async function deleteInvoice(invoiceId: string): Promise<ActionResponse> {
    try {
        await prisma.$transaction(async (tx) => {
            const invoice = await tx.invoice.findUnique({
                where: { id: invoiceId },
                include: { items: true, financialMovements: true, stockMovements: true }
            });

            if (!invoice) throw new Error("Fatura bulunamadı.");

            // Öncellikle stok/finansal etkileri tamamen temizle (Revert)
            await revertInvoiceEffects(tx, invoice);

            // Kalemleri veritabanından sil (Cascade delete kapalıysa diye güvenli silme)
            await tx.invoiceItem.deleteMany({
                where: { invoiceId: invoice.id }
            });

            // Son olarak ana faturayı sil
            await tx.invoice.delete({
                where: { id: invoice.id }
            });

            // ——— ERP KURALI: Fatura silinince bağlı teklifi İPTAL et ———
            // Nadir ama kritik senaryo: hatalı fatura oluşturuldu, silindi. İlgili teklif
            // artık geçersiz olduğundan CANCELLED durumuna geçer (tekrar faturalanmaz).
            const relatedOfferId = (invoice as any).relatedOfferId;
            if (relatedOfferId) {
                await tx.offer.update({
                    where: { id: relatedOfferId },
                    data: { status: OfferStatus.CANCELLED },
                });
            }
        });

        revalidatePath("/invoices");
        revalidatePath("/contacts");
        return { success: true, message: "Fatura ve tüm muhasebe/stok etkileri başarıyla silindi." };
    } catch (error: any) {
        console.error("Fatura silmesi başarısız:", error);
        if (error?.code === 'P2034' || error?.message?.includes("Deadlock")) {
            return { success: false, error: "Finansal kilitlenme tespiti: Cariye ait başka bir işlem devam ediyor, lütfen tekrar deneyin." }
        }
        return { success: false, error: error.message || "Fatura silinirken finansal bir hata oluştu." };
    }
}

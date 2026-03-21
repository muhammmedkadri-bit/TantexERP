"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";
import { MovementType, OfferStatus, Prisma } from "@prisma/client";
import { generateNextDocumentNumber } from "@/lib/actions/numbering";
import { calculateDocumentTotals } from "@/lib/utils/math";

const offerSchema = z.object({
    offerNumber: z.string().optional().or(z.literal("")),
    title: z.string().optional(),
    customerMode: z.enum(["existing", "new"]).optional(),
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
    validUntil: z.coerce.date(),
    dueDate: z.coerce.date().optional(),
    withholdingRate: z.number().min(0).max(100).default(0),
    tevkifatRate: z.number().min(0).max(10).default(0).optional(),
    tevkifatAmount: z.number().min(0).default(0).optional(),
    generalDiscount: z.number().min(0).default(0).optional(),
    generalDiscountType: z.string().default("PERCENT").optional(),
    notes: z.string().optional(),
    categoryId: z.string().optional(),
    personnelId: z.string().optional(),
    // Totals passed from form for record keeping
    subTotal: z.number().optional(),
    taxTotal: z.number().optional(),
    grandTotal: z.number().optional(),
    discountTotal: z.number().optional(),
    withholdingAmount: z.number().optional(),
    items: z.array(z.object({
        productId: z.string().optional().default(""),
        productName: z.string().optional().default(""),
        isNewProduct: z.boolean().optional().default(false),
        unit: z.string().optional().default("Adet"),
        quantity: z.number().positive("Miktar pozitif olmalı"),
        unitPrice: z.number().nonnegative("Birim fiyat negatif olamaz"),
        taxRate: z.number().min(0).max(100, "Vergi oranı 0-100 arası olmalı"),
        // z.coerce.number(): RHF boş string ("") güvenle 0'a çevrilir. max(100): iskonto %100'den büyük olamaz.
        discount1: z.coerce.number().min(0).max(100, "İskonto %100'den büyük olamaz").default(0).optional(),
        discount1Type: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        discount2: z.coerce.number().min(0).max(100, "İskonto %100'den büyük olamaz").default(0).optional(),
        discount2Type: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        discount3: z.coerce.number().min(0).max(100, "İskonto %100'den büyük olamaz").default(0).optional(),
        discount3Type: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        description: z.string().optional(),
        // OTV/OIV: Türkiye'de ÖTV oranları %150, %220 gibi rakamlara çıkabilir — max(100) YASAK.
        otv: z.coerce.number().min(0).default(0).optional(),
        otvType: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
        oiv: z.coerce.number().min(0).default(0).optional(),
        oivType: z.enum(["PERCENT", "AMOUNT"]).default("PERCENT").optional(),
    })).min(1, "En az bir kalem olmalı"),
});

export async function createOffer(data: any) {
    const validated = offerSchema.safeParse(data);
    if (!validated.success) {
        return { error: validated.error.flatten().fieldErrors };
    }
    const validatedData = validated.data;

    try {
        const result = await prisma.$transaction(async (tx) => {
            let contactId = validatedData.contactId;

            // 1. Yeni Müşteri Oluşturma
            if (validatedData.customerMode === "new" && validatedData.newCustomer) {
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
                        type: "CUSTOMER",
                    }
                });
                contactId = newContact.id;
            }

            if (!contactId) throw new Error("Müşteri seçilmeli veya oluşturulmalıdır.");

            // 2. Teklif Numarası Üretme (Eğer formdan gelmediyse)
            let finalNumber = validatedData.offerNumber;
            if (!finalNumber) {
                finalNumber = await generateNextDocumentNumber("OFFER");
            }

            // --- 2b. AUTO-CREATE INTERCEPTOR (Yeni Ürün Otomatik Yaratma) ---
            // Free-text kalemler (productId "") gelirse, sistem veritabanında anında bir ürün yaratır
            // ve onun ID'sini satıra enjekte eder. Foreign Key hatalarını önler.
            const resolvedItems = await Promise.all(
                validatedData.items.map(async (item) => {
                    const mutableItem = { ...item };

                    if (!mutableItem.productId || mutableItem.productId === "" || mutableItem.isNewProduct) {
                        const nameSlug = mutableItem.productName
                            .trim()
                            .toLowerCase()
                            .replace(/[^a-z0-9]/g, "-")
                            .slice(0, 20);
                        const sku = `OTX-${crypto.randomUUID().split("-")[0].toUpperCase()}-${nameSlug}`;

                        const newProduct = await tx.product.create({
                            data: {
                                name: mutableItem.productName.trim() || "İsimsiz Ürün",
                                unit: mutableItem.unit ?? "Adet",
                                purchasePrice: Number(mutableItem.unitPrice) || 0,
                                sellingPrice: Number(mutableItem.unitPrice) || 0,
                                taxRate: Number(mutableItem.taxRate) || 0,
                                sku,
                            },
                        });

                        mutableItem.productId = newProduct.id;
                    }

                    return mutableItem;
                })
            );

            // --- BACKEND RECALCULATION (ZERO-TRUST Server-Side Calculation - IFRS) ---
            // Security: As in invoices, we NEVER trust financial totals coming from the client payload.
            const calculatedServerTotals = calculateDocumentTotals({
                ...validatedData,
                generalDiscount: validatedData.generalDiscount || 0,
                generalDiscountType: (validatedData.generalDiscountType || "PERCENT") as "PERCENT" | "AMOUNT",
                tevkifatRate: validatedData.tevkifatRate || 0,
                withholdingRate: validatedData.withholdingRate || 0,
                items: resolvedItems // CALCULATE USING THE RESOLVED ITEMS
            });

            const calculatedSubTotal = Math.round((Number(calculatedServerTotals.subTotal) || 0) * 100) / 100;
            const calculatedTaxTotal = Math.round((Number(calculatedServerTotals.taxTotal) || 0) * 100) / 100;
            const calculatedGrandTotal = Math.round((Number(calculatedServerTotals.grandTotal) || 0) * 100) / 100;

            const discountAmount = Math.round((Number(calculatedServerTotals.discountTotal) || 0) * 100) / 100;
            const whAmount = Math.round((Number(calculatedServerTotals.withholdingAmount) || 0) * 100) / 100;
            const tevkifatAmt = Math.round((Number(calculatedServerTotals.tevkifatAmount) || 0) * 100) / 100;

            // 3. Teklif ve Kalemlerini Oluşturma
            const offer = await tx.offer.create({
                data: {
                    offerNumber: finalNumber!,
                    title: validatedData.title,
                    contactId: contactId,
                    date: validatedData.date,
                    validUntil: validatedData.validUntil,
                    dueDate: validatedData.dueDate,
                    currency: validatedData.currency,
                    paymentTerms: validatedData.paymentTerms,
                    priceListId: validatedData.priceListId,
                    notes: validatedData.notes,
                    salesCategoryId: validatedData.categoryId && validatedData.categoryId !== "none" ? validatedData.categoryId : null,
                    personnelId: validatedData.personnelId && validatedData.personnelId !== "none" ? validatedData.personnelId : null,

                    // Toplamlar
                    subTotal: calculatedSubTotal,
                    taxTotal: calculatedTaxTotal,
                    grandTotal: calculatedGrandTotal,
                    discountTotal: discountAmount,
                    withholdingRate: validatedData.withholdingRate,
                    withholdingAmount: validatedData.withholdingAmount || 0,
                    tevkifatRate: validatedData.tevkifatRate,
                    tevkifatAmount: validatedData.tevkifatAmount || 0,
                    generalDiscount: validatedData.generalDiscount,
                    generalDiscountType: validatedData.generalDiscountType,

                    items: {
                        create: resolvedItems.map(item => {
                            // DATA PIPELINE FIX: JS Float Precision Guards Applied (To match Invoice behavior)
                            const quantity = parseFloat(Number(item.quantity || 0).toFixed(2));
                            const unitPrice = parseFloat(Number(item.unitPrice || 0).toFixed(2));
                            const taxRate = parseFloat(Number(item.taxRate || 0).toFixed(2));

                            const baseAmount = quantity * unitPrice;
                            const taxAmount = parseFloat(((baseAmount * taxRate) / 100).toFixed(2));
                            const totalAmount = parseFloat((baseAmount + taxAmount).toFixed(2));

                            return {
                                productId: item.productId!,
                                quantity,
                                unitPrice,
                                taxRate,
                                taxAmount,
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
                            };
                        })
                    }
                }
            });

            return offer;
        });

        revalidatePath("/offers");
        revalidatePath("/contacts/[id]", "page");
        revalidatePath("/", "layout");

        return { success: true, data: serialize(result) };
    } catch (error: any) {
        console.error("Teklif oluşturulurken hata:", error);
        return { error: error.message || "Teklif oluşturulamadı." };
    }
}

export async function convertOfferToInvoice(offerId: string) {
    try {
        const result = await prisma.$transaction(async (tx) => {
            // 1. Teklifi ve kalemlerini al
            const offer = await tx.offer.findUnique({
                where: { id: offerId },
                include: { items: true }
            });

            if (!offer) throw new Error("Teklif bulunamadı.");
            if (offer.convertedInvoiceId) throw new Error("Bu teklif zaten faturaya dönüştürülmüş.");

            // 2. Yeni Fatura Numarası Üret
            const invoiceNumber = await generateNextDocumentNumber("INVOICE");

            // 3. Faturayı Oluştur
            const invoice = await tx.invoice.create({
                data: {
                    invoiceNumber,
                    type: "SALE",
                    contactId: offer.contactId,
                    date: new Date(),
                    dueDate: offer.validUntil, // Teklifin son geçerlilik tarihi faturanın vadesi olur
                    currency: offer.currency,
                    title: offer.title || "Satış Faturası",
                    paymentTerms: offer.paymentTerms,
                    notes: offer.notes,

                    subTotal: offer.subTotal,
                    taxTotal: offer.taxTotal,
                    grandTotal: offer.grandTotal,

                    discount1: offer.discount1,
                    discount1Type: offer.discount1Type,
                    discount2: offer.discount2,
                    discount2Type: offer.discount2Type,
                    discount3: offer.discount3,
                    discount3Type: offer.discount3Type,
                    discountTotal: offer.discountTotal,

                    withholdingRate: offer.withholdingRate,
                    withholdingAmount: offer.withholdingAmount,

                    generalDiscount: offer.generalDiscount,
                    generalDiscountType: offer.generalDiscountType,
                    tevkifatRate: offer.tevkifatRate,
                    tevkifatAmount: offer.tevkifatAmount,

                    status: "UNPAID",
                    remainingBalance: offer.grandTotal,

                    // Sınıflandırma
                    salesCategoryId: (offer as any).salesCategoryId,
                    personnelId: (offer as any).personnelId,
                    priceListId: offer.priceListId,

                    // Referans
                    offerId: offer.id,

                    items: {
                        create: offer.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            taxRate: item.taxRate,
                            taxAmount: item.taxAmount,
                            totalAmount: item.totalAmount,
                            description: item.description,

                            discount1: item.discount1,
                            discount1Type: item.discount1Type,
                            discount2: item.discount2,
                            discount2Type: item.discount2Type,
                            discount3: item.discount3,
                            discount3Type: item.discount3Type,

                            otv: item.otv,
                            otvType: item.otvType,
                            oiv: item.oiv,
                            oivType: item.oivType,

                            withholdingRate: item.withholdingRate
                        }))
                    }
                }
            });

            // 4. Teklifi Güncelle (Durumunu CONVERTED yap ve fatura ID'sini bağla)
            await tx.offer.update({
                where: { id: offerId },
                data: {
                    status: "CONVERTED",
                    convertedInvoiceId: invoice.id
                }
            });

            return invoice;
        });

        revalidatePath("/offers");
        revalidatePath("/invoices");
        return { success: true, invoiceId: result.id };
    } catch (error: any) {
        console.error("Faturaya dönüştürme hatası:", error);
        return { success: false, error: error.message || "Dönüştürme başarısız oldu." };
    }
}

export async function getOffers(filters: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
} = {}) {
    try {
        const page = Math.max(1, filters.page || 1);
        const limit = filters.limit || 10;

        // 2. Prisma için atlama (skip) matematiğini yap
        const skip = (page - 1) * limit;
        const where: Prisma.OfferWhereInput = {};

        if (filters.status && filters.status !== "ALL") {
            if (filters.status === "EXPIRED") {
                // "Süresi Geçmiş" DB'de status değil; geçerlilik tarihi geçmiş ve hâlâ aktif olan teklifler
                where.validUntil = { lt: new Date() };
                where.status = { notIn: ["ACCEPTED", "CONVERTED", "CANCELLED"] as any };
            } else {
                where.status = filters.status as any;
            }
        }


        if (filters.search) {
            where.OR = [
                { offerNumber: { contains: filters.search, mode: "insensitive" } },
                { title: { contains: filters.search, mode: "insensitive" } },
                { contact: { name: { contains: filters.search, mode: "insensitive" } } },
            ];
        }

        const [offers, totalCount] = await Promise.all([
            prisma.offer.findMany({
                where,
                include: {
                    contact: { select: { name: true } },
                },
                orderBy: { date: "desc" },
                skip,
                take: limit,
            }),
            prisma.offer.count({ where }),
        ]);

        const mappedOffers = offers.map(offer => ({
            ...offer,
            grandTotal: Number(offer.grandTotal),
            subTotal: Number(offer.subTotal),
            taxTotal: Number(offer.taxTotal),
        }));

        return serialize({
            offers: mappedOffers,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
            currentPage: page,
        });
    } catch (error) {
        console.error("Failed to fetch offers:", error);
        return serialize({ offers: [], totalCount: 0, totalPages: 0, currentPage: 1 });
    }
}

export async function getOfferById(id: string) {
    try {
        const offerInclude: Prisma.OfferInclude = {
            contact: true,
            items: { include: { product: true } },
            salesCategory: true,
            personnel: true,
        };
        const offer = await prisma.offer.findUnique({
            where: { id },
            include: offerInclude,
        });

        if (!offer) return { error: "Teklif bulunamadı" };

        return serialize(offer);
    } catch (error) {
        console.error("Failed to fetch offer:", error);
        return { error: "Teklif getirilemedi" };
    }
}

export async function updateOfferStatus(offerId: string, newStatus: string) {
    try {
        await prisma.offer.update({
            where: { id: offerId },
            data: { status: newStatus as any },
        });

        revalidatePath("/offers");
        revalidatePath(`/offers/${offerId}`);
        return { success: true };
    } catch (error) {
        console.error("Failed to update offer status:", error);
        return { error: "Durum güncellenemedi" };
    }
}

export async function updateOfferStatusBulk(offerIds: string[], newStatus: string) {
    try {
        await prisma.offer.updateMany({
            where: { id: { in: offerIds } },
            data: { status: newStatus as any },
        });

        revalidatePath("/offers");
        return { success: true };
    } catch (error) {
        console.error("Failed to update offers status bulk:", error);
        return { error: "Toplu durum güncellemesi başarısız oldu" };
    }
}

// --- Validation Schemas ---
const UpdateOfferCategorySchema = z.object({
    offerId: z.string().cuid("Geçersiz teklif ID."),
    salesCategoryId: z.string().cuid("Geçersiz kategori ID.").nullable(),
});

const UpdateOfferPersonnelSchema = z.object({
    offerId: z.string().cuid("Geçersiz teklif ID."),
    personnelId: z.string().cuid("Geçersiz sorumlu ID.").nullable(),
});

// --- Category & Personnel Update Actions ---

export async function updateOfferCategory(
    offerId: string,
    salesCategoryId: string | null,
): Promise<{ success: boolean; error?: string; message?: string }> {
    const parsed = UpdateOfferCategorySchema.safeParse({ offerId, salesCategoryId });
    if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0]?.message ?? "Geçersiz veri." };
    }

    try {
        const categoryUpdate: Prisma.OfferUncheckedUpdateInput = {
            salesCategoryId: parsed.data.salesCategoryId,
        };
        await prisma.offer.update({
            where: { id: parsed.data.offerId },
            data: categoryUpdate,
        });

        revalidatePath("/offers");
        revalidatePath(`/offers/${offerId}`);
        return { success: true, message: "Teklif kategorisi güncellendi." };
    } catch (error) {
        console.error("[updateOfferCategory] Hata:", error);
        return { success: false, error: "Kategori kaydedilemedi. Lütfen tekrar deneyiniz." };
    }
}

export async function updateOfferPersonnel(
    offerId: string,
    personnelId: string | null,
): Promise<{ success: boolean; error?: string; message?: string }> {
    const parsed = UpdateOfferPersonnelSchema.safeParse({ offerId, personnelId });
    if (!parsed.success) {
        return { success: false, error: parsed.error.issues[0]?.message ?? "Geçersiz veri." };
    }

    try {
        const personnelUpdate: Prisma.OfferUncheckedUpdateInput = {
            personnelId: parsed.data.personnelId,
        };
        await prisma.offer.update({
            where: { id: parsed.data.offerId },
            data: personnelUpdate,
        });

        revalidatePath("/offers");
        revalidatePath(`/offers/${offerId}`);
        return { success: true, message: "Teklif sorumlusu güncellendi." };
    } catch (error) {
        console.error("[updateOfferPersonnel] Hata:", error);
        return { success: false, error: "Sorumlu kaydedilemedi. Lütfen tekrar deneyiniz." };
    }
}

// ─── Bulk Field Update (Category / Personnel / ValidUntil) ───────────────────

export async function bulkUpdateOffers(
    offerIds: string[],
    data: {
        salesCategoryId?: string | null;
        personnelId?: string | null;
        validUntil?: Date;
    },
): Promise<{ success: boolean; count?: number; error?: string }> {
    if (!offerIds || offerIds.length === 0) {
        return { success: false, error: "Hiç teklif seçilmedi." };
    }

    const updatePayload: Prisma.OfferUncheckedUpdateManyInput = {};

    if ("salesCategoryId" in data) updatePayload.salesCategoryId = data.salesCategoryId;
    if ("personnelId" in data) updatePayload.personnelId = data.personnelId;
    if (data.validUntil !== undefined) updatePayload.validUntil = data.validUntil;

    try {
        const result = await prisma.offer.updateMany({
            where: { id: { in: offerIds } },
            data: updatePayload,
        });

        revalidatePath("/offers");
        return { success: true, count: result.count };
    } catch (error) {
        console.error("[bulkUpdateOffers] Hata:", error);
        return { success: false, error: "Toplu güncelleme başarısız oldu." };
    }
}

// ─── Bulk Delete / Cancel ────────────────────────────────────────────────────

export async function deleteOffersBulk(
    offerIds: string[],
): Promise<{ success: boolean; count?: number; error?: string }> {
    if (!offerIds || offerIds.length === 0) {
        return { success: false, error: "Hiç teklif seçilmedi." };
    }

    try {
        // Only delete offers that are NOT already converted to an invoice
        const result = await prisma.offer.deleteMany({
            where: {
                id: { in: offerIds },
                convertedInvoiceId: null, // Guard: don't delete linked invoices
            },
        });

        revalidatePath("/offers");
        return { success: true, count: result.count };
    } catch (error) {
        console.error("[deleteOffersBulk] Hata:", error);
        return { success: false, error: "Toplu silme başarısız oldu." };
    }
}


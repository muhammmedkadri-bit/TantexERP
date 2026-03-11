"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";

import {
    priceListSchema,
    priceListItemSchema,
    type PriceListFormValues,
    type PriceListItemFormValues
} from "@/lib/validations/price-lists";

// --- Actions ---

export async function getPriceLists() {
    try {
        const priceLists = await prisma.priceList.findMany({
            orderBy: { createdAt: "desc" },
            include: {
                items: {
                    select: { id: true },
                },
            },
        });

        const formattedPriceLists = priceLists.map((pl) => ({
            ...pl,
            _count: {
                items: pl.items.length,
            },
        }));

        return { success: true, data: serialize(formattedPriceLists) };
    } catch (error) {
        console.error("Error fetching price lists:", error);
        return { success: false, error: "Fiyat listeleri alınırken bir hata oluştu." };
    }
}

export async function getPriceList(id: string) {
    try {
        const priceList = await prisma.priceList.findUnique({
            where: { id },
            include: {
                items: {
                    include: {
                        product: true,
                    },
                },
            },
        });

        if (!priceList) {
            return { success: false, error: "Fiyat listesi bulunamadı." };
        }

        return { success: true, data: serialize(priceList) };
    } catch (error) {
        console.error("Error fetching price list:", error);
        return { success: false, error: "Fiyat listesi detayları alınırken bir hata oluştu." };
    }
}

export async function createPriceList(data: PriceListFormValues) {
    const result = priceListSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: "Geçersiz veri formatı." };
    }

    try {
        // If this represents a default list, unset other defaults
        if (result.data.isDefault) {
            await prisma.priceList.updateMany({
                where: { isDefault: true },
                data: { isDefault: false },
            });
        }

        const priceList = await prisma.priceList.create({
            data: {
                name: result.data.name,
                type: result.data.type,
                adjustmentRate: result.data.adjustmentRate,
                isDefault: result.data.isDefault,
                isActive: result.data.isActive,
            },
        });

        revalidatePath("/products/price-lists");
        return { success: true, data: serialize(priceList) };
    } catch (error) {
        console.error("Error creating price list:", error);
        return { success: false, error: "Fiyat listesi oluşturulurken bir hata oluştu." };
    }
}

export async function updatePriceList(id: string, data: PriceListFormValues) {
    const result = priceListSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: "Geçersiz veri formatı." };
    }

    try {
        if (result.data.isDefault) {
            await prisma.priceList.updateMany({
                where: { isDefault: true, id: { not: id } },
                data: { isDefault: false },
            });
        }

        const priceList = await prisma.priceList.update({
            where: { id },
            data: {
                name: result.data.name,
                type: result.data.type,
                adjustmentRate: result.data.adjustmentRate,
                isDefault: result.data.isDefault,
                isActive: result.data.isActive,
            },
        });

        revalidatePath("/products/price-lists");
        revalidatePath(`/products/price-lists/${id}`);
        return { success: true, data: serialize(priceList) };
    } catch (error) {
        console.error("Error updating price list:", error);
        return { success: false, error: "Fiyat listesi güncellenirken bir hata oluştu." };
    }
}

export async function deletePriceList(id: string) {
    try {
        await prisma.priceList.delete({
            where: { id },
        });

        revalidatePath("/products/price-lists");
        return { success: true, message: "Fiyat listesi silindi." };
    } catch (error) {
        console.error("Error deleting price list:", error);
        return { success: false, error: "Fiyat listesi silinirken bir hata oluştu." };
    }
}

const upsertPriceListItemSchema = z.object({
    priceListId: z.string(),
    productId: z.string(),
    price: z.number().optional(),
});

export async function upsertPriceListItem(rawInput: z.infer<typeof upsertPriceListItemSchema>) {
    try {
        const input = upsertPriceListItemSchema.parse(rawInput);
        const { priceListId, productId } = input;
        let { price } = input;

        // If price is not provided, calculate it based on List Type
        if (price === undefined) {
            const [priceList, product] = await Promise.all([
                prisma.priceList.findUnique({ where: { id: priceListId } }),
                prisma.product.findUnique({ where: { id: productId } })
            ]);

            if (!priceList || !product) {
                return { success: false, error: "Liste veya ürün bulunamadı." };
            }

            let basePrice = Number(product.sellingPrice);

            if (priceList.type === "DYNAMIC" && priceList.adjustmentRate) {
                const rate = Number(priceList.adjustmentRate);
                price = basePrice * (1 + rate / 100);
            } else {
                // FIXED list or DYNAMIC without rate (defaults to base price)
                price = basePrice;
            }
        }

        const priceListItem = await prisma.priceListItem.upsert({
            where: {
                priceListId_productId: {
                    priceListId,
                    productId,
                },
            },
            update: {
                price,
            },
            create: {
                priceListId,
                productId,
                price: price!, // price is definitely assigned above
            },
        });

        revalidatePath(`/products/price-lists/${priceListId}`);
        return { success: true, data: serialize(priceListItem) };
    } catch (error) {
        console.error("Error upserting price list item:", error);
        return { success: false, error: "Fiyat kaydedilirken bir hata oluştu." };
    }
}

export async function deletePriceListItem(id: string, priceListId: string) {
    try {
        await prisma.priceListItem.delete({
            where: { id },
        });

        revalidatePath(`/products/price-lists/${priceListId}`);
        return { success: true, message: "Ürün fiyatı listeden kaldırıldı." };
    } catch (error) {
        console.error("Error deleting price list item:", error);
        return { success: false, error: "Ürün fiyatı silinirken bir hata oluştu." };
    }
}

// Logic to calculate price for a specific product given a price list
export async function calculateProductPrice(productId: string, priceListId: string) {
    try {
        const product = await prisma.product.findUnique({
            where: { id: productId },
        });
        if (!product) return null;

        const priceList = await prisma.priceList.findUnique({
            where: { id: priceListId },
            include: {
                items: {
                    where: { productId },
                },
            },
        });
        if (!priceList) return Number(product.sellingPrice);

        // Logic:
        // 1. If FIXED list, check for item override. If exists, use it. Else use base product price.
        // 2. If DYNAMIC list, use base product price * (1 + rate/100).
        //    (Future: could also allow overrides in dynamic lists, but keeping simple as per plan: overrides are mostly for FIXED)
        //    Actually, if a DYNAMIC list *has* an item override, should we use it?
        //    The prompt said "FIXED List: Look up PriceListItem... DYNAMIC List: Calculate..."
        //    Let's stick to strict interpretation unless it makes sense otherwise.
        //    However, usually overrides should trump calculation.
        //    Let's assume:
        //    - If PriceListItem exists => USE IT (Specific override)
        //    - Else if DYNAMIC => Calculate
        //    - Else (FIXED & no item) => Base Price

        // Check strict overrides first
        const overrideItem = priceList.items[0];
        if (overrideItem) {
            return Number(overrideItem.price);
        }

        const basePrice = Number(product.sellingPrice);

        if (priceList.type === "DYNAMIC" && priceList.adjustmentRate) {
            const rate = Number(priceList.adjustmentRate);
            const adjusted = basePrice * (1 + rate / 100);
            return adjusted;
        }

        // Default for FIXED without override, or DYNAMIC without rate:
        return basePrice;

    } catch (error) {
        console.error("Error calculating price:", error);
        return null;
    }
}

export async function addAllProductsToList(priceListId: string) {
    try {
        const priceList = await prisma.priceList.findUnique({
            where: { id: priceListId },
        });

        if (!priceList) {
            return { success: false, error: "Fiyat listesi bulunamadı." };
        }

        const products = await prisma.product.findMany({
            select: { id: true, sellingPrice: true },
        });

        if (products.length === 0) {
            return { success: false, error: "Sistemde hiç ürün bulunmamaktadır." };
        }

        const operations = products.map((product) => {
            let price = Number(product.sellingPrice);

            if (priceList.type === "DYNAMIC" && priceList.adjustmentRate) {
                const rate = Number(priceList.adjustmentRate);
                price = price * (1 + rate / 100);
            }

            return prisma.priceListItem.upsert({
                where: {
                    priceListId_productId: {
                        priceListId: priceListId,
                        productId: product.id,
                    },
                },
                update: {
                    price: price,
                },
                create: {
                    priceListId: priceListId,
                    productId: product.id,
                    price: price,
                },
            });
        });

        await Promise.all(operations);

        revalidatePath(`/products/price-lists/${priceListId}`);
        return { success: true, message: `${products.length} ürün listeye eklendi/güncellendi.` };
    } catch (error) {
        console.error("Error adding all products to list:", error);
        return { success: false, error: "Toplu işlem sırasında bir hata oluştu." };
    }
}


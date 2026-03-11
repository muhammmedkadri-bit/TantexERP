"use server";

import prisma from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { serialize } from "@/lib/utils/serialize";
import { calculateStock } from "@/lib/utils/stock-calculator";

const stockAdjustmentSchema = z.object({
    productId: z.string().min(1, "Ürün seçilmelidir"),
    type: z.enum(["ADJUSTMENT_IN", "ADJUSTMENT_OUT"]),
    quantity: z.number().positive("Miktar 0'dan büyük olmalıdır"),
    description: z.string().min(1, "Açıklama girilmelidir"),
    warehouseId: z.string().default("default-warehouse"), // Future support for multiple warehouses
});

export async function adjustStock(data: z.infer<typeof stockAdjustmentSchema>) {
    try {
        const { productId, type, quantity, description, warehouseId } = stockAdjustmentSchema.parse(data);

        // Ensure warehouse exists (default fallback)
        const warehouse = await prisma.warehouse.upsert({
            where: { id: warehouseId },
            update: {},
            create: { id: warehouseId, name: "Varsayılan Depo" }
        });

        // Create inventory movement
        await prisma.stockMovement.create({
            data: {
                productId,
                warehouseId: warehouse.id,
                type,
                quantity,
                description,
                date: new Date(),
            }
        });

        revalidatePath(`/products/${productId}`);
        revalidatePath("/products");

        return { success: true };
    } catch (error) {
        console.error("Failed to adjust stock:", error);
        return { error: "Stok düzeltme işlemi başarısız oldu." };
    }
}

export async function getProductStockHistory(productId: string) {
    try {
        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                stockMovements: {
                    orderBy: { date: "desc" },
                    include: {
                        invoice: {
                            select: { invoiceNumber: true }
                        }
                    }
                }
            }
        });

        if (!product) return { error: "Ürün bulunamadı" };

        return serialize(product.stockMovements);
    } catch (error) {
        console.error("Failed to fetch stock history:", error);
        return { error: "Geçmiş yüklenemedi" };
    }
}

export async function getProductStats(productId: string) {
    try {
        const movements = await prisma.stockMovement.findMany({
            where: { productId },
            select: {
                type: true,
                quantity: true,
            }
        });

        const totalSold = movements
            .filter(m => m.type === "OUT")
            .reduce((sum, m) => sum + Number(m.quantity), 0);

        // Current stock is already calculated via virtual field or we could sum it up here if needed
        // For accurate current stock, we can sum (IN + ADJ_IN) - (OUT + ADJ_OUT)
        // For accurate current stock, we can sum (IN + ADJ_IN) - (OUT + ADJ_OUT)
        const currentStock = calculateStock(movements);

        return {
            totalSold,
            currentStock
        };
    } catch (error) {
        console.error("Stat fetch error:", error);
        return null;
    }
}

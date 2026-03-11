"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";

const warehouseSchema = z.object({
    name: z.string().min(2, "Depo adı en az 2 karakter olmalıdır"),
    address: z.string().optional(),
});

export async function getWarehouses() {
    try {
        const warehouses = await prisma.warehouse.findMany({
            include: {
                stocks: {
                    include: {
                        product: {
                            select: {
                                purchasePrice: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                createdAt: "asc",
            },
        });

        const aggregatedWarehouses = warehouses.map((warehouse) => {
            const activeStocks = warehouse.stocks.filter(stock => Number(stock.quantity) > 0);
            const totalProducts = activeStocks.length;
            const totalQuantity = activeStocks.reduce((sum, stock) => sum + Number(stock.quantity), 0);
            const totalValue = activeStocks.reduce((sum, stock) => {
                const price = Number(stock.product.purchasePrice) || 0;
                const qty = Number(stock.quantity);
                return sum + (price * qty);
            }, 0);

            return {
                id: warehouse.id,
                name: warehouse.name,
                address: warehouse.address,
                totalProducts,
                totalQuantity,
                totalValue,
            };
        });

        return serialize(aggregatedWarehouses);
    } catch (error) {
        console.error("Failed to fetch warehouses:", error);
        return serialize([]);
    }
}


export async function createWarehouse(data: z.infer<typeof warehouseSchema>) {
    const validatedFields = warehouseSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            error: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await prisma.warehouse.create({
            data: validatedFields.data,
        });

        revalidatePath("/products/warehouses");
        return { success: true };
    } catch (error) {
        console.error("Failed to create warehouse:", error);
        return { error: "Depo oluşturulurken bir hata oluştu." };
    }
}

export async function getWarehouseDetails(id: string) {
    try {
        const warehouse = await prisma.warehouse.findUnique({
            where: { id },
            include: {
                stocks: {
                    include: {
                        product: true,
                    },
                    orderBy: {
                        quantity: "desc"
                    }
                },
            },
        });

        if (!warehouse) return null;

        // Calculate Stats
        const activeStocks = warehouse.stocks.filter(stock => Number(stock.quantity) > 0);
        const totalProducts = activeStocks.length;
        const totalQuantity = activeStocks.reduce((sum, stock) => sum + Number(stock.quantity), 0);
        const totalValue = activeStocks.reduce((sum, stock) => {
            const price = Number(stock.product.purchasePrice) || 0;
            const qty = Number(stock.quantity);
            return sum + (price * qty);
        }, 0);

        // Map stocks for table view
        const stocks = warehouse.stocks.map(stock => ({
            id: stock.id,
            productName: stock.product.name,
            sku: stock.product.sku,
            quantity: Number(stock.quantity),
            unit: stock.product.unit,
            purchasePrice: Number(stock.product.purchasePrice) || 0,
            totalValue: (Number(stock.product.purchasePrice) || 0) * Number(stock.quantity)
        }));

        return serialize({
            id: warehouse.id,
            name: warehouse.name,
            address: warehouse.address,
            totalProducts,
            totalQuantity,
            totalValue,
            stocks
        });
    } catch (error) {
        console.error("Failed to fetch warehouse details:", error);
        return null;
    }
}

export async function updateWarehouse(id: string, data: z.infer<typeof warehouseSchema>) {
    const validatedFields = warehouseSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            error: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await prisma.warehouse.update({
            where: { id },
            data: validatedFields.data,
        });

        revalidatePath("/products/warehouses");
        revalidatePath(`/products/warehouses/${id}`);
        return { success: true };
    } catch (error) {
        console.error("Failed to update warehouse:", error);
        return { error: "Depo güncellenirken bir hata oluştu." };
    }
}

// 🛡️ ADIM 2: BACKEND SİLME KALKANI
export async function deleteWarehouse(id: string) {
    try {
        // Son kalan depo koruması — silmeden önce kontrol et!
        const totalWarehouses = await prisma.warehouse.count();
        if (totalWarehouses <= 1) {
            return {
                error: "Sistemde en az 1 adet aktif depo bulunmak zorundadır. İkinci bir depo eklemeden mevcut son depoyu silemezsiniz!",
            };
        }

        await prisma.warehouse.delete({ where: { id } });

        revalidatePath("/products/warehouses");
        return { success: true };
    } catch (error) {
        console.error("Failed to delete warehouse:", error);
        return { error: "Depo silinirken bir hata oluştu." };
    }
}

export async function getWarehouseStock(warehouseId: string, productId: string) {
    try {
        const stock = await prisma.warehouseStock.findUnique({
            where: {
                productId_warehouseId: {
                    productId,
                    warehouseId
                }
            }
        });
        return stock ? Number(stock.quantity) : 0;
    } catch (error) {
        return 0;
    }
}

/**
 * Returns the ID of the default warehouse ("Ana Depo").
 * If no warehouse exists, creates one.
 */
export async function getDefaultWarehouseId() {
    try {
        // 1. Try to find "Ana Depo" or "Merkez Depo" first
        let warehouse = await prisma.warehouse.findFirst({
            where: { name: { in: ["Ana Depo", "Merkez Depo"] } }
        });

        // 2. If not found by name, take the very first one created
        if (!warehouse) {
            warehouse = await prisma.warehouse.findFirst({
                orderBy: { createdAt: 'asc' }
            });
        }

        // 3. If ABSOLUTELY no warehouse exists, create "Ana Depo"
        if (!warehouse) {
            warehouse = await prisma.warehouse.create({
                data: {
                    name: "Ana Depo",
                    address: "Otomatik Oluşturuldu (Sistem Başlangıcı)"
                }
            });
        }

        return warehouse.id;
    } catch (error) {
        console.error("Critical Error: Could not get or create default warehouse", error);
        throw new Error("Varsayılan depo bulunamadı ve oluşturulamadı.");
    }
}

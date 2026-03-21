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
                isDefault: warehouse.isDefault,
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
            productId: stock.productId,
            productName: stock.product.name,
            sku: stock.product.sku,
            quantity: Number(stock.quantity),
            unit: stock.product.unit,
            purchasePrice: Number(stock.product.purchasePrice) || 0,
            taxRate: Number(stock.product.taxRate) || 0,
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
 * Returns the ID of the default warehouse.
 * Priority: isDefault flag → name match → oldest → auto-create.
 */
export async function getDefaultWarehouseId() {
    try {
        // 1. Prefer the warehouse flagged as default
        let warehouse = await prisma.warehouse.findFirst({
            where: { isDefault: true }
        });

        // 2. Fallback: find by well-known names
        if (!warehouse) {
            warehouse = await prisma.warehouse.findFirst({
                where: { name: { in: ["Ana Depo", "Merkez Depo"] } }
            });
        }

        // 3. Fallback: oldest warehouse
        if (!warehouse) {
            warehouse = await prisma.warehouse.findFirst({
                orderBy: { createdAt: 'asc' }
            });
        }

        // 4. If no warehouse at all — auto-create
        if (!warehouse) {
            warehouse = await prisma.warehouse.create({
                data: {
                    name: "Ana Depo",
                    address: "Otomatik Oluşturuldu (Sistem Başlangıcı)",
                    isDefault: true,
                }
            });
        }

        return warehouse.id;
    } catch (error) {
        console.error("Critical Error: Could not get or create default warehouse", error);
        throw new Error("Varsayılan depo bulunamadı ve oluşturulamadı.");
    }
}

// ─── Financial Stats per Warehouse ───────────────────────────────────────────
export async function getWarehousesWithStats() {
    try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const warehouses = await prisma.warehouse.findMany({
            include: {
                stocks: {
                    where: { quantity: { gt: 0 } },
                    include: {
                        product: {
                            select: { purchasePrice: true, sellingPrice: true },
                        },
                    },
                },
                stockMovements: {
                    where: {
                        type: "OUT",
                        createdAt: { gte: thirtyDaysAgo },
                        invoice: { type: "SALE" },
                    },
                    include: {
                        product: { select: { sellingPrice: true } },
                    },
                },
            },
            orderBy: { createdAt: "asc" },
        });

        const result = warehouses.map((warehouse) => {
            const totalVariety = warehouse.stocks.length;

            const totalCost = parseFloat(
                warehouse.stocks
                    .reduce((sum, s) => sum + Number(s.quantity) * (Number(s.product.purchasePrice) || 0), 0)
                    .toFixed(2)
            );

            const lastMonthRevenue = parseFloat(
                warehouse.stockMovements
                    .reduce((sum, sm) => sum + Number(sm.quantity) * (Number(sm.product.sellingPrice) || 0), 0)
                    .toFixed(2)
            );

            return {
                id: warehouse.id,
                name: warehouse.name,
                address: warehouse.address,
                isDefault: warehouse.isDefault,
                totalVariety,
                totalCost,
                lastMonthRevenue,
            };
        });

        return serialize(result);
    } catch (error) {
        console.error("Failed to fetch warehouse stats:", error);
        return serialize([]);
    }
}

// ─── Set Default Warehouse (atomic) ──────────────────────────────────────────
export async function setDefaultWarehouse(id: string) {
    try {
        await prisma.$transaction([
            prisma.warehouse.updateMany({ data: { isDefault: false } }),
            prisma.warehouse.update({ where: { id }, data: { isDefault: true } }),
        ]);
        revalidatePath("/products/warehouses");
        return { success: true };
    } catch (error) {
        console.error("Failed to set default warehouse:", error);
        return { error: "Varsayılan depo ayarlanamadı." };
    }
}

// ─── Adjust Stock (Inventory Count / Sayım) ───────────────────────────────────
export async function adjustStock(
    warehouseId: string,
    productId: string,
    realQuantity: number,
    reason: string
): Promise<{ success: true } | { error: string }> {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Get current stock record
            const stock = await tx.warehouseStock.findFirst({
                where: { warehouseId, productId },
            });

            const currentQty = stock ? Number(stock.quantity) : 0;
            const diff = realQuantity - currentQty;

            if (diff === 0) return; // Nothing to do

            const movementType = diff > 0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT";

            // 2. Upsert the warehouse stock
            await tx.warehouseStock.upsert({
                where: {
                    productId_warehouseId: { productId, warehouseId },
                },
                create: {
                    warehouseId,
                    productId,
                    quantity: realQuantity,
                },
                update: {
                    quantity: realQuantity,
                },
            });

            // 3. Create the movement log
            await tx.stockMovement.create({
                data: {
                    type: movementType,
                    quantity: Math.abs(diff),
                    productId,
                    warehouseId,
                    description: reason || "Fiziksel sayım düzeltmesi",
                },
            });
        });

        revalidatePath(`/products/warehouses/${warehouseId}`);
        return { success: true };
    } catch (error) {
        console.error("adjustStock failed:", error);
        return { error: "Stok sayımı kaydedilemedi." };
    }
}

// ─── Transfer Stock (Depot to Depot) ─────────────────────────────────────────
export async function transferStock(
    fromWarehouseId: string,
    toWarehouseId: string,
    productId: string,
    quantity: number,
    notes: string
): Promise<{ success: true } | { error: string }> {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Validate source stock
            const sourceStock = await tx.warehouseStock.findFirst({
                where: { warehouseId: fromWarehouseId, productId },
            });

            const currentQty = sourceStock ? Number(sourceStock.quantity) : 0;
            if (currentQty < quantity) {
                throw new Error(`Yetersiz stok. Mevcut: ${currentQty}, Talep: ${quantity}`);
            }

            // 2. Decrease source warehouse
            await tx.warehouseStock.update({
                where: { productId_warehouseId: { productId, warehouseId: fromWarehouseId } },
                data: { quantity: { decrement: quantity } },
            });

            // 3. Upsert destination warehouse
            await tx.warehouseStock.upsert({
                where: { productId_warehouseId: { productId, warehouseId: toWarehouseId } },
                create: { warehouseId: toWarehouseId, productId, quantity },
                update: { quantity: { increment: quantity } },
            });

            const description = notes || `${fromWarehouseId} → ${toWarehouseId} transferi`;

            // 4. Create TRANSFER_OUT movement in source
            await tx.stockMovement.create({
                data: {
                    type: "TRANSFER_OUT",
                    quantity,
                    productId,
                    warehouseId: fromWarehouseId,
                    description,
                },
            });

            // 5. Create TRANSFER_IN movement in destination
            await tx.stockMovement.create({
                data: {
                    type: "TRANSFER_IN",
                    quantity,
                    productId,
                    warehouseId: toWarehouseId,
                    description,
                },
            });
        });

        revalidatePath(`/products/warehouses/${fromWarehouseId}`);
        revalidatePath(`/products/warehouses/${toWarehouseId}`);
        return { success: true };
    } catch (error) {
        const msg = error instanceof Error ? error.message : "Transfer gerçekleştirilemedi.";
        console.error("transferStock failed:", error);
        return { error: msg };
    }
}


"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const productSchema = z.object({
    name: z.string().min(2, "Ürün adı en az 2 karakter olmalıdır"),
    sku: z.string().optional(),
    barcode: z.string().optional(),
    unit: z.string().default("Adet"),
    purchasePrice: z.coerce.number().optional().or(z.literal(0)),
    sellingPrice: z.coerce.number().min(0, "Satış fiyatı 0'dan küçük olamaz"),
    taxRate: z.coerce.number().default(20),
    stock: z.coerce.number().optional().default(0),
    warehouseId: z.string().optional(),
});

import { serialize } from "@/lib/utils/serialize";
import { calculateStock } from "@/lib/utils/stock-calculator";
import { StockMovementType } from "@prisma/client";
import { getDefaultWarehouseId } from "./warehouse";

export async function getProducts() {
    try {
        const products = await prisma.product.findMany({
            include: {
                stockMovements: {
                    select: {
                        quantity: true,
                        type: true,
                    },
                },
                priceListItems: true,
            },
            orderBy: {
                name: "asc",
            },
        });

        const mappedProducts = products.map((product) => {
            const currentStock = calculateStock(product.stockMovements);

            return {
                ...product,
                currentStock,
            };
        });

        return serialize(mappedProducts);
    } catch (error) {
        // Database connection error - return empty list with silent fallback
        if ((error as any)?.code === 'ECONNREFUSED' || (error as any)?.code === 'P1001') {
            return serialize([]);
        }
        console.error("Failed to fetch products:", error);
        return serialize([]);
    }
}

export async function createProduct(data: z.infer<typeof productSchema>) {
    const validatedFields = productSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            error: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const initialStock = validatedFields.data.stock || 0;
        let targetWarehouseId = validatedFields.data.warehouseId;

        // If stock is entered but no warehouse selected, use Default "Ana Depo"
        if (initialStock > 0 && !targetWarehouseId) {
            targetWarehouseId = await getDefaultWarehouseId();
        }

        // Generate SKU if not provided
        const sku = validatedFields.data.sku || `SKU-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        // Prepare Create Data
        const createData: any = {
            name: validatedFields.data.name,
            sku: sku,
            barcode: validatedFields.data.barcode || null,
            unit: validatedFields.data.unit,
            purchasePrice: validatedFields.data.purchasePrice,
            sellingPrice: validatedFields.data.sellingPrice,
            taxRate: validatedFields.data.taxRate,
            stock: initialStock, // SYNC: Write total stock to main Product table
        };

        // If we have stock and a target warehouse, add nested writes
        if (initialStock > 0 && targetWarehouseId) {
            createData.warehouseStocks = {
                create: {
                    warehouseId: targetWarehouseId,
                    quantity: initialStock
                }
            };

            createData.stockMovements = {
                create: {
                    type: StockMovementType.OPENING,
                    quantity: initialStock,
                    warehouseId: targetWarehouseId,
                    date: new Date(),
                    description: "Yeni ürün kartı açılışı - Başlangıç Stoğu"
                }
            };
        }

        await prisma.product.create({
            data: createData,
        });

        revalidatePath("/products");
        revalidatePath("/products/warehouses");
        return { success: true };
    } catch (error) {
        console.error("Failed to create product:", error);
        if ((error as any).code === "P2002") {
            return { error: "Bu SKU veya Barkod zaten kullanımda." };
        }
        return { error: "Ürün oluşturulurken bir hata oluştu." };
    }
}

export async function getProduct(id: string) {
    try {
        const product = await prisma.product.findUnique({
            where: { id },
        });

        if (!product) return null;

        return serialize(product);
    } catch (error) {
        console.error("Failed to fetch product:", error);
        return null;
    }
}

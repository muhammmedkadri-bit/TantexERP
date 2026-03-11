"use server";

import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";

// Workaround for Prisma enum runtime issue
const CategoryTypeValues = ["SALE", "EXPENSE", "EMPLOYEE", "CITY", "PRODUCT", "BRAND"] as const;

const categorySchema = z.object({
    name: z.string().min(1, "Kategori adı boş olamaz"),
    type: z.enum(CategoryTypeValues),
    icon: z.string().optional().nullable(),
    color: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

export async function getAllCategories() {
    try {
        const categories = await db.category.findMany({
            orderBy: {
                createdAt: "desc",
            },
        });
        return serialize(categories);
    } catch (error) {
        console.error("Kategoriler getirilemedi:", error);
        return serialize([]);
    }
}

export async function getCategoriesByType(type: CategoryFormData["type"]) {
    try {
        const categories = await db.category.findMany({
            where: { type: type as any },
            orderBy: {
                name: "asc",
            },
        });
        return serialize(categories);
    } catch (error) {
        console.error(`Kategoriler getirilemedi (tip: ${type}):`, error);
        return serialize([]);
    }
}

export async function createCategory(data: CategoryFormData) {
    const validatedFields = categorySchema.safeParse(data);

    if (!validatedFields.success) {
        const errorMessages = validatedFields.error.issues.map(err => err.message).join(", ");
        return {
            error: `Doğrulama hatası: ${errorMessages}`,
        };
    }

    try {
        const category = await db.category.create({
            data: validatedFields.data as any,
        });

        revalidatePath("/settings/categories");
        return { success: true, data: serialize(category) };
    } catch (error: any) {
        console.error("Kategori oluşturulurken hata:", error);

        if (error.code === "P2002") {
            return { error: "Bu isimde bir kategori bu tipte zaten mevcut." };
        }

        return { error: `Kategori oluşturulamadı: ${error.message || "Bilinmeyen bir hata oluştu."}` };
    }
}

export async function updateCategory(id: string, data: Partial<CategoryFormData>) {
    try {
        const category = await db.category.update({
            where: { id },
            data: data as any,
        });

        revalidatePath("/settings/categories");
        return { success: true, data: serialize(category) };
    } catch (error: any) {
        console.error("Kategori güncellenirken hata:", error);

        if (error.code === "P2002") {
            return { error: "Bu isimde bir kategori bu tipte zaten mevcut." };
        }
        if (error.code === "P2025") {
            return { error: "Güncellenmek istenen kategori bulunamadı." };
        }

        return { error: `Kategori güncellenemedi: ${error.message || "Bilinmeyen bir hata oluştu."}` };
    }
}

export async function deleteCategory(id: string) {
    try {
        await db.category.delete({
            where: { id },
        });

        revalidatePath("/settings/categories");
        return { success: true };
    } catch (error: any) {
        console.error("Kategori silinirken hata:", error);

        if (error.code === "P2025") {
            return { error: "Silinmek istenen kategori zaten mevcut değil." };
        }
        if (error.code === "P2003") {
            return { error: "Bu kategori diğer verilerle bağlantılı olduğu için silinemez." };
        }

        return { error: `Kategori silinemedi: ${error.message || "Bilinmeyen bir hata oluştu."}` };
    }
}

export async function getSalesCategories() {
    return getCategoriesByType("SALE");
}

export async function getPersonnel() {
    return getCategoriesByType("EMPLOYEE");
}

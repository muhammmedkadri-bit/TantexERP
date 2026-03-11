"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Zod Validation Schema ────────────────────────────────────────────────────
// percentage2/percentage3: boş string, null, undefined veya 0 gelirse null → Prisma'ya temiz veri

const optionalPercentage = z
    .union([z.coerce.number(), z.literal("")])  // boş string kabul edilir, coerce onu 0'a çevirir
    .transform((v) => (v === "" || Number(v) <= 0 ? null : Number(v))) // 0 veya boş → null
    .nullable()
    .optional();

const discountPresetSchema = z.object({
    name: z.string().min(1, "Lütfen bir etiket giriniz.").max(100),
    percentage: z
        .number({ message: "Geçerli bir oran giriniz." })
        .min(0.01, "Oran 0'dan büyük olmalıdır.")
        .max(100, "Oran %100'den büyük olamaz."),
    percentage2: optionalPercentage,
    percentage3: optionalPercentage,
    isDefault: z.boolean().optional().default(false),
    contactId: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function serialize(data: unknown): unknown {
    return JSON.parse(JSON.stringify(data, (_, val) =>
        typeof val === "bigint" ? val.toString() : val
    ));
}

// Kuruş kesinliği: JS Number → Decimal hassasiyetli string
// Defence-in-depth: NaN / Infinity'ye karşı mutlak guard
function toPreciseDecimal(value: number): string {
    if (!isFinite(value) || isNaN(value)) {
        throw new Error(`Geçersiz iskonto oranı: ${value}`);
    }
    return (Math.round(value * 100) / 100).toFixed(2);
}

// Opsiyonel iskonto alanları için null-safe varyant
// null / undefined / 0 / NaN gelirse DB'ye null yazılır
function toPreciseDecimalOrNull(value: number | null | undefined): string | null {
    if (value == null || isNaN(Number(value)) || Number(value) <= 0) return null;
    return (Math.round(Number(value) * 100) / 100).toFixed(2);
}

// ─── READ ─────────────────────────────────────────────────────────────────────
// Standard ActionResponse format: { success, data, error? }
// — getPriceLists ile aynı sözleşme. Decimal alanları inline Number'a çevrilir.
export async function getDiscountPresets(contactId?: string | null) {
    try {
        const presets = await prisma.discountPreset.findMany({
            where: contactId
                ? { OR: [{ contactId: null }, { contactId }] }
                : undefined,
            orderBy: [{ isDefault: "desc" }, { name: "asc" }],
            include: {
                contact: { select: { id: true, name: true } },
            },
        });

        const data = presets.map(p => ({
            ...p,
            percentage: Number(p.percentage),
            percentage2: p.percentage2 != null ? Number(p.percentage2) : null,
            percentage3: p.percentage3 != null ? Number(p.percentage3) : null,
        }));
        return { success: true as const, data };
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : "Bilinmeyen hata";
        console.error("[discount-presets] getDiscountPresets hatası:", msg);
        return {
            success: false as const,
            data: [],
            error: "Bağlantı hatası: İskonto şablonları yüklenemedi. Lütfen sayfayı yenileyin.",
        };
    }
}

// ─── CREATE ───────────────────────────────────────────────────────────────────
export async function createDiscountPreset(formData: unknown) {
    try {
        const validated = discountPresetSchema.safeParse(formData);
        if (!validated.success) {
            return {
                success: false,
                error: validated.error.flatten().fieldErrors,
            };
        }

        const { name, percentage, percentage2, percentage3, isDefault, contactId, description } = validated.data;

        // Varsayılan çakışmasını önle: aynı kapsam içinde önceki varsayılanı kaldır
        if (isDefault) {
            await prisma.discountPreset.updateMany({
                where: { isDefault: true, contactId: contactId ?? null },
                data: { isDefault: false },
            });
        }

        const preset = await prisma.discountPreset.create({
            data: {
                name,
                percentage: toPreciseDecimal(percentage),
                percentage2: toPreciseDecimalOrNull(percentage2),
                percentage3: toPreciseDecimalOrNull(percentage3),
                isDefault: isDefault ?? false,
                contactId: contactId || null,
                description: description || null,
            },
        });

        revalidatePath("/products/price-lists");
        return { success: true, data: serialize(preset) };
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error("[PRISMA ERROR] createDiscountPreset:", error);
        return {
            success: false,
            error: `Veritabanı hatası: ${msg}`,
        };
    }
}

// ─── UPDATE ───────────────────────────────────────────────────────────────────
export async function updateDiscountPreset(id: string, formData: unknown) {
    try {
        const validated = discountPresetSchema.safeParse(formData);
        if (!validated.success) {
            return {
                success: false,
                error: validated.error.flatten().fieldErrors,
            };
        }

        const { name, percentage, percentage2, percentage3, isDefault, contactId, description } = validated.data;

        if (isDefault) {
            await prisma.discountPreset.updateMany({
                where: { isDefault: true, contactId: contactId ?? null, NOT: { id } },
                data: { isDefault: false },
            });
        }

        const preset = await prisma.discountPreset.update({
            where: { id },
            data: {
                name,
                percentage: toPreciseDecimal(percentage),
                percentage2: toPreciseDecimalOrNull(percentage2),
                percentage3: toPreciseDecimalOrNull(percentage3),
                isDefault: isDefault ?? false,
                contactId: contactId || null,
                description: description || null,
            },
        });

        revalidatePath("/products/price-lists");
        return { success: true, data: serialize(preset) };
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error("[PRISMA ERROR] updateDiscountPreset:", error);
        return {
            success: false,
            error: `Veritabanı hatası: ${msg}`,
        };
    }
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
export async function deleteDiscountPreset(id: string) {
    try {
        await prisma.discountPreset.delete({ where: { id } });
        revalidatePath("/products/price-lists");
        return { success: true };
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : "Bilinmeyen hata";
        console.error("[discount-presets] deleteDiscountPreset hatası:", msg);
        return { success: false, error: "İskonto şablonu silinemedi. Lütfen tekrar deneyin." };
    }
}

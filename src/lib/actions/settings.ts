"use server";

import prisma from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const settingsSchema = z.object({
    companyName: z.string().min(1, "Şirket adı zorunludur"),
    email: z.string().email("Geçerli bir e-posta giriniz").optional().or(z.literal("")),
    phone: z.string().optional(),
    address: z.string().optional(),
    taxId: z.string().optional(),
    taxOffice: z.string().optional(),
    logoUrl: z.string().optional(),
    currency: z.string().default("TRY"),
});

export async function getSettings() {
    try {
        const settings = await prisma.settings.findFirst();

        if (!settings) {
            // Create default settings if none exist
            return await prisma.settings.create({
                data: {
                    companyName: "Şirket Adı",
                    currency: "TRY",
                },
            });
        }

        return settings;
    } catch (error) {
        console.error("Failed to fetch settings:", error);
        return null; // Should handle this UI side
    }
}

export async function updateSettings(data: z.infer<typeof settingsSchema>) {
    try {
        const validated = settingsSchema.parse(data);

        // Check if settings exist
        const existing = await prisma.settings.findFirst();

        let settings;
        if (existing) {
            settings = await prisma.settings.update({
                where: { id: existing.id },
                data: validated,
            });
        } else {
            settings = await prisma.settings.create({
                data: validated,
            });
        }

        revalidatePath("/settings");
        return { success: true, data: settings };
    } catch (error) {
        console.error("Failed to update settings:", error);
        return { error: "Ayarlar güncellenemedi." };
    }
}

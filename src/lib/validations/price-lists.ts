import { z } from "zod";

// --- Schemas ---

export const priceListSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(1, "Liste adı zorunludur."),
    type: z.enum(["FIXED", "DYNAMIC"]),
    adjustmentRate: z.coerce.number().optional().nullable(),
    isDefault: z.boolean().default(false),
    isActive: z.boolean().default(true),
});

export const priceListItemSchema = z.object({
    id: z.string().optional(),
    priceListId: z.string(),
    productId: z.string(),
    price: z.coerce.number().min(0, "Fiyat 0'dan küçük olamaz."),
});

// --- Types ---

export type PriceListFormValues = z.infer<typeof priceListSchema>;
export type PriceListItemFormValues = z.infer<typeof priceListItemSchema>;

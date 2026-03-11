import { z } from "zod";

// --- Shared Types ---

/** Standard response shape from all mutation server actions */
export type ActionResponse = {
    success: boolean;
    message?: string;
    error?: string;
};

// --- Invoice Inline-Edit Schemas ---

export const UpdateInvoiceCategorySchema = z.object({
    invoiceId: z.string().trim().min(1, "Fatura ID boş olamaz."),
    /** null = kategori temizle */
    categoryId: z.string().trim().min(1).nullable(),
});

export const UpdateInvoicePersonnelSchema = z.object({
    invoiceId: z.string().trim().min(1, "Fatura ID boş olamaz."),
    /** null = sorumluyu temizle */
    personnelId: z.string().trim().min(1).nullable(),
});

export type UpdateInvoiceCategoryInput = z.infer<typeof UpdateInvoiceCategorySchema>;
export type UpdateInvoicePersonnelInput = z.infer<typeof UpdateInvoicePersonnelSchema>;

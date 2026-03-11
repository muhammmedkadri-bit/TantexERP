import { z } from "zod";

const offerItemSchema = z.object({
    productId: z.string().min(1, "Ürün seçilmelidir"),
    quantity: z.number().min(0.0001, "Miktar 0'dan büyük olmalıdır"),
    unitPrice: z.number().min(0, "Birim fiyat 0'dan küçük olamaz"),
    taxRate: z.number().min(0, "KDV oranı geçersiz"),
});

const offerSchema = z.object({
    offerNumber: z.string().min(1, "Teklif numarası gereklidir"),
    contactId: z.string().min(1, "Müşteri seçilmelidir"),
    priceListId: z.string().optional(),
    currency: z.string().default("TRY"),
    paymentTerms: z.string().default("0"),
    date: z.date().default(() => new Date()),
    validUntil: z.date(),
    notes: z.string().optional(),
    items: z.array(offerItemSchema).min(1, "En az bir kalem eklenmelidir"),
});

// Test data matching the form
const testData = {
    offerNumber: `TEK-${Date.now().toString().slice(-9)}`,
    contactId: "some-contact-id",
    currency: "TRY",
    paymentTerms: "0",
    date: new Date(),
    validUntil: new Date(new Date().setDate(new Date().getDate() + 30)),
    notes: undefined,
    items: [
        {
            productId: "some-product-id",
            quantity: 1,
            unitPrice: 120,
            taxRate: 20,
        }
    ],
};

console.log("Testing validation with data:", JSON.stringify(testData, null, 2));

const result = offerSchema.safeParse(testData);

if (!result.success) {
    console.error("VALIDATION FAILED:", result.error.flatten());
} else {
    console.log("VALIDATION PASSED ✓");
    console.log("Validated data:", result.data);
}

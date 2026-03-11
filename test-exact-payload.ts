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
    date: z.coerce.date().default(() => new Date()),
    validUntil: z.coerce.date(),
    notes: z.string().optional(),
    items: z.array(offerItemSchema).min(1, "En az bir kalem eklenmelidir"),
});

// EXACT payload from browser network tab
const browserPayload = {
    "offerNumber": "TEK-905515047",
    "contactId": "cmkvq5uqa0000wm7mvyl0uyag",
    "currency": "TRY",
    "paymentTerms": "0",
    "date": "$D2026-02-01T00:29:14.587Z",  // This is the issue!
    "validUntil": "$D2026-03-03T00:00:00.000Z",  // This too!
    "notes": "Test notu",
    "items": [
        {
            "productId": "cmkvq6hl00002wm7mcx3ftjdc",
            "quantity": 1,
            "unitPrice": 120,
            "taxRate": 20
        }
    ]
};

console.log("=== Testing with EXACT browser payload ===");
const result = offerSchema.safeParse(browserPayload);

if (!result.success) {
    console.error("❌ VALIDATION FAILED:");
    console.error(JSON.stringify(result.error.flatten(), null, 2));
} else {
    console.log("✅ VALIDATION PASSED!");
    console.log("Validated data:", result.data);
}

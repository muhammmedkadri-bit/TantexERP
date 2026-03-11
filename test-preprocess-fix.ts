import { z } from "zod";

const offerItemSchema = z.object({
    productId: z.string().min(1, "Ürün seçilmelidir"),
    quantity: z.number().min(0.0001, "Miktar 0'dan büyük olmalıdır"),
    unitPrice: z.number().min(0, "Birim fiyat 0'dan küçük olamaz"),
    taxRate: z.number().min(0, "KDV oranı geçersiz"),
});

// Helper to handle Next.js Server Action date serialization
const preprocessDate = (val: unknown) => {
    if (typeof val === "string" && val.startsWith("$D")) {
        return new Date(val.slice(2)); // Remove "$D" prefix
    }
    if (typeof val === "string") {
        return new Date(val);
    }
    return val;
};

const offerSchema = z.object({
    offerNumber: z.string().min(1, "Teklif numarası gereklidir"),
    contactId: z.string().min(1, "Müşteri seçilmelidir"),
    priceListId: z.string().optional(),
    currency: z.string().default("TRY"),
    paymentTerms: z.string().default("0"),
    date: z.preprocess(preprocessDate, z.date()).default(() => new Date()),
    validUntil: z.preprocess(preprocessDate, z.date()),
    notes: z.string().optional(),
    items: z.array(offerItemSchema).min(1, "En az bir kalem eklenmelidir"),
});

// EXACT payload from browser network tab
const browserPayload = {
    "offerNumber": "TEK-905515047",
    "contactId": "cmkvq5uqa0000wm7mvyl0uyag",
    "currency": "TRY",
    "paymentTerms": "0",
    "date": "$D2026-02-01T00:29:14.587Z",
    "validUntil": "$D2026-03-03T00:00:00.000Z",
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

console.log("=== Testing with preprocessDate fix ===");
const result = offerSchema.safeParse(browserPayload);

if (!result.success) {
    console.error("❌ VALIDATION FAILED:");
    console.error(JSON.stringify(result.error.flatten(), null, 2));
} else {
    console.log("✅ VALIDATION PASSED!");
    console.log("Validated date field:", result.data.date);
    console.log("Validated validUntil field:", result.data.validUntil);
}

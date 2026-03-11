/**
 * math.test.ts
 * Unit tests for src/lib/utils/math.ts
 * Run with: npx vitest run src/lib/utils/math.test.ts
 */

import { describe, it, expect } from "vitest";
import { calculateDocumentTotals, applyDiscount, r2 } from "./math";

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Builds a minimal CalculationParams object with sane defaults */
const params = (
    items: Parameters<typeof calculateDocumentTotals>[0]["items"],
    overrides: Partial<Parameters<typeof calculateDocumentTotals>[0]> = {}
): Parameters<typeof calculateDocumentTotals>[0] => ({
    items,
    generalDiscount: 0,
    generalDiscountType: "PERCENT",
    withholdingRate: 0,
    tevkifatRate: 0,
    ...overrides,
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 1 — STANDART HESAPLAMA (Standard Calculation)
// ─────────────────────────────────────────────────────────────────────────────

describe("Phase 1 — Standard Calculation: mixed products, mixed VAT rates", () => {
    /**
     * Scenario:
     *   Ürün A: 3 adet × 100 TL, KDV %20  → brüt 300 TL, KDV 60 TL
     *   Ürün B: 2 adet × 50 TL,  KDV %10  → brüt 100 TL, KDV 10 TL
     *   Toplam brüt: 400 TL, Toplam KDV: 70 TL, Genel Toplam: 470 TL
     */
    const result = calculateDocumentTotals(
        params([
            { quantity: 3, unitPrice: 100, taxRate: 20 },
            { quantity: 2, unitPrice: 50, taxRate: 10 },
        ])
    );

    it("subTotal equals gross before any discounts", () => {
        expect(result.subTotal).toBe(400);
    });

    it("no discounts → discountTotal is 0", () => {
        expect(result.discountTotal).toBe(0);
    });

    it("netTaxBase equals subTotal when no discounts", () => {
        expect(result.netTaxBase).toBe(400);
    });

    it("taxTotal is sum of per-item VAT amounts (60 + 10 = 70)", () => {
        expect(result.taxTotal).toBe(70);
    });

    it("grandTotal = netTaxBase + taxTotal (400 + 70 = 470)", () => {
        expect(result.grandTotal).toBe(470);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 2 — SIFIR DEĞERLER (Zero Values)
// ─────────────────────────────────────────────────────────────────────────────

describe("Phase 2 — Zero Values: no NaN, no Infinity", () => {
    it("zero quantity → all outputs are exactly 0, not NaN", () => {
        const result = calculateDocumentTotals(
            params([{ quantity: 0, unitPrice: 100, taxRate: 18 }])
        );
        expect(result.subTotal).toBe(0);
        expect(result.taxTotal).toBe(0);
        expect(result.grandTotal).toBe(0);
        // Guard against NaN explicitly
        expect(Number.isNaN(result.grandTotal)).toBe(false);
    });

    it("zero unitPrice → all outputs are exactly 0, not NaN", () => {
        const result = calculateDocumentTotals(
            params([{ quantity: 5, unitPrice: 0, taxRate: 8 }])
        );
        expect(result.subTotal).toBe(0);
        expect(result.taxTotal).toBe(0);
        expect(result.grandTotal).toBe(0);
        expect(Number.isNaN(result.grandTotal)).toBe(false);
    });

    it("empty string quantity (passed as '') → treated as 0", () => {
        const result = calculateDocumentTotals(
            params([{ quantity: "", unitPrice: 50, taxRate: 18 }])
        );
        expect(result.subTotal).toBe(0);
        expect(Number.isNaN(result.grandTotal)).toBe(false);
    });

    it("empty string unitPrice (passed as '') → treated as 0", () => {
        const result = calculateDocumentTotals(
            params([{ quantity: 3, unitPrice: "", taxRate: 18 }])
        );
        expect(result.subTotal).toBe(0);
        expect(Number.isNaN(result.grandTotal)).toBe(false);
    });

    it("zero generalDiscount → no generalDiscountAmount deducted", () => {
        const result = calculateDocumentTotals(
            params(
                [{ quantity: 1, unitPrice: 200, taxRate: 18 }],
                { generalDiscount: 0, generalDiscountType: "PERCENT" }
            )
        );
        expect(result.generalDiscountAmount).toBe(0);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 3 — ZİNCİRLEME İSKONTOLAR (Cascading Line Discounts)
// ─────────────────────────────────────────────────────────────────────────────

describe("Phase 3 — Cascading Line Discounts", () => {
    /**
     * 1 adet × 1000 TL, KDV %18
     * 1. iskonto: %10 PERCENT  → 1000 - 100  = 900
     * 2. iskonto: 50 AMOUNT    → 900  - 50   = 850
     * 3. iskonto: %5 PERCENT   → 850  - 42.5 = 807.5
     *
     * netTaxBase = 807.5
     * taxTotal   = 807.5 × 0.18 = 145.35
     * grandTotal = 807.5 + 145.35 = 952.85
     */
    const result = calculateDocumentTotals(
        params([{
            quantity: 1,
            unitPrice: 1000,
            taxRate: 18,
            discount1: 10,
            discount1Type: "PERCENT",
            discount2: 50,
            discount2Type: "AMOUNT",
            discount3: 5,
            discount3Type: "PERCENT",
        }])
    );

    it("netTaxBase after 3 cascading discounts is 807.5", () => {
        expect(result.netTaxBase).toBe(807.5);
    });

    it("discountTotal equals 1000 - 807.5 = 192.5", () => {
        expect(result.discountTotal).toBe(192.5);
    });

    it("taxTotal is calculated on the discounted base (807.5 × 18% = 145.35)", () => {
        expect(result.taxTotal).toBe(145.35);
    });

    it("grandTotal is netTaxBase + taxTotal (807.5 + 145.35 = 952.85)", () => {
        expect(result.grandTotal).toBe(952.85);
    });

    it("PERCENT discount cannot reduce amount below 0", () => {
        const safe = applyDiscount(100, 150, "PERCENT"); // 150% discount
        expect(safe).toBe(0);
    });

    it("AMOUNT discount cannot reduce amount below 0", () => {
        const safe = applyDiscount(100, 999, "AMOUNT"); // 999 TL discount on 100 TL item
        expect(safe).toBe(0);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 4 — GENEL İSKONTO + TEVKİFAT + STOPAJ (Global Discount & Withholding)
// ─────────────────────────────────────────────────────────────────────────────

describe("Phase 4 — General Discount + Tevkifat + Stopaj", () => {
    /**
     * 1 ürün: 1 × 1000 TL, KDV %18
     * Genel İskonto: %10 PERCENT → matrah 900 TL
     * KDV: 900 × 0.18 = 162 TL
     * Tevkifat (KDV üzerinden 5/10): 162 × (5/10) = 81 TL
     * Stopaj (%10 net matrah üzerinden): 900 × 0.10 = 90 TL
     * grandTotal = 900 + 162 - 81 - 90 = 891 TL
     */
    const result = calculateDocumentTotals(
        params(
            [{ quantity: 1, unitPrice: 1000, taxRate: 18 }],
            {
                generalDiscount: 10,
                generalDiscountType: "PERCENT",
                withholdingRate: 10,
                tevkifatRate: 5, // 5/10 tevkifat
            }
        )
    );

    it("generalDiscountAmount is 10% of 1000 = 100", () => {
        expect(result.generalDiscountAmount).toBe(100);
    });

    it("netTaxBase after general discount is 900", () => {
        expect(result.netTaxBase).toBe(900);
    });

    it("taxTotal is calculated on post-discount base (900 × 18% = 162)", () => {
        expect(result.taxTotal).toBe(162);
    });

    it("tevkifatAmount is 5/10 of KDV (162 × 0.5 = 81)", () => {
        expect(result.tevkifatAmount).toBe(81);
    });

    it("withholdingAmount (stopaj) is 10% of netTaxBase (900 × 10% = 90)", () => {
        expect(result.withholdingAmount).toBe(90);
    });

    it("grandTotal = 900 + 162 - 81 - 90 = 891", () => {
        expect(result.grandTotal).toBe(891);
    });

    it("AMOUNT generalDiscount cannot exceed subtotal (clamped)", () => {
        const result = calculateDocumentTotals(
            params(
                [{ quantity: 1, unitPrice: 200, taxRate: 18 }],
                { generalDiscount: 999, generalDiscountType: "AMOUNT" }
            )
        );
        // generalDiscountAmount should be clamped to the subtotal (200), not 999
        expect(result.generalDiscountAmount).toBeLessThanOrEqual(200);
    });

    it("PERCENT generalDiscount is clamped at 100% (cannot exceed subtotal)", () => {
        const result = calculateDocumentTotals(
            params(
                [{ quantity: 1, unitPrice: 500, taxRate: 18 }],
                { generalDiscount: 120, generalDiscountType: "PERCENT" } // 120% → must clamp
            )
        );
        expect(result.generalDiscountAmount).toBeLessThanOrEqual(500);
        expect(result.netTaxBase).toBeGreaterThanOrEqual(0);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// PHASE 5 — FLOAT HASSASIYETI (Floating-Point Precision)
// ─────────────────────────────────────────────────────────────────────────────

describe("Phase 5 — Floating-Point Precision (0.1 + 0.2 problem)", () => {
    it("r2() rounds correctly to 2 decimal places", () => {
        // Raw JS: 0.1 + 0.2 = 0.30000000000000004
        expect(r2(0.1 + 0.2)).toBe(0.3);
        // 1.004999... in IEEE 754 → rounds down correctly to 1.00 (expected behaviour)
        expect(r2(1.004)).toBe(1);
        // 2.565 in IEEE754 is slightly above 2.565 → rounds up to 2.57
        expect(r2(2.565)).toBe(2.57);
        // Clear half-up case
        expect(r2(1.235)).toBe(1.24);
    });

    it("grandTotal is never a raw floating-point artifact", () => {
        /**
         * 3 adet × 0.1 TL, KDV %0  → toplam = 0.30000...04 in raw JS
         * r2 uygulandığında: 0.30
         */
        const result = calculateDocumentTotals(
            params([{ quantity: 3, unitPrice: 0.1, taxRate: 0 }])
        );
        expect(result.grandTotal).toBe(0.3);
        // Must not be > 2 decimal places
        expect(result.grandTotal.toString()).not.toContain("0000000");
    });

    it("taxTotal with repeating decimals is safely rounded", () => {
        /**
         * 1 × 100 TL, KDV %3  → KDV = 3.00 (clean)
         * 1 × 100 TL, KDV %3 → brüt 100, KDV 3 → exact
         * Test with rate that causes repeating decimal:
         * 1 × 10 TL, KDV %3 = 0.3 (clean), but:
         * 2 × 3.33 TL, KDV %18 → base=6.66, KDV=6.66×0.18=1.1988 → rounds to 1.20
         */
        const result = calculateDocumentTotals(
            params([{ quantity: 2, unitPrice: 3.33, taxRate: 18 }])
        );
        const decimalPlaces = (result.taxTotal.toString().split(".")[1] || "").length;
        expect(decimalPlaces).toBeLessThanOrEqual(2);
    });

    it("multiple items with float prices sum correctly without drift", () => {
        // 10 items × 0.1 TL → should be exactly 1.00, not 0.9999999...
        const items = Array.from({ length: 10 }, () => ({
            quantity: 1 as number,
            unitPrice: 0.1 as number,
            taxRate: 0,
        }));
        const result = calculateDocumentTotals(params(items));
        expect(result.subTotal).toBe(1);
        expect(result.grandTotal).toBe(1);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// BONUS — EDGE CASES
// ─────────────────────────────────────────────────────────────────────────────

describe("Bonus — Additional edge cases", () => {
    it("single item, no discounts, zero VAT → grandTotal = subTotal", () => {
        const result = calculateDocumentTotals(
            params([{ quantity: 5, unitPrice: 200, taxRate: 0 }])
        );
        expect(result.grandTotal).toBe(1000);
        expect(result.taxTotal).toBe(0);
    });

    it("empty items array → all zeros, no crash", () => {
        const result = calculateDocumentTotals(params([]));
        expect(result.grandTotal).toBe(0);
        expect(result.taxTotal).toBe(0);
        expect(result.subTotal).toBe(0);
        expect(Number.isNaN(result.grandTotal)).toBe(false);
    });

    it("high-value invoice (100k TL) → precision still held", () => {
        const result = calculateDocumentTotals(
            params([{ quantity: 1000, unitPrice: 100, taxRate: 20 }])
        );
        expect(result.subTotal).toBe(100_000);
        expect(result.taxTotal).toBe(20_000);
        expect(result.grandTotal).toBe(120_000);
    });
});

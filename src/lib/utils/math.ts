// src/lib/utils/math.ts

export interface CalculationItem {
    quantity: number | "";
    unitPrice: number | "";
    taxRate: number;
    discount1?: number | "";
    discount1Type?: "PERCENT" | "AMOUNT";
    discount2?: number | "";
    discount2Type?: "PERCENT" | "AMOUNT";
    discount3?: number | "";
    discount3Type?: "PERCENT" | "AMOUNT";
    // ÖTV & ÖİV (Türk Vergi Mevzuatı)
    otv?: number | "";
    otvType?: "PERCENT" | "AMOUNT";
    oiv?: number | "";
    oivType?: "PERCENT" | "AMOUNT";
}

export interface CalculationParams {
    items: CalculationItem[];
    generalDiscount: number | "";
    generalDiscountType: "PERCENT" | "AMOUNT";
    withholdingRate: number | "";
    tevkifatRate: number | "";
}

// Yuvarlama yardımcısı (2 ondalık)
export const r2 = (n: number) => Math.round(n * 100) / 100;

// Satır iskonto yardımcısı
export const applyDiscount = (amount: number, value: number | "" | undefined, type: "PERCENT" | "AMOUNT" | undefined): number => {
    const v = Math.abs(parseFloat(value?.toString() || "0"));
    if (!v || isNaN(v)) return amount;
    const deduction = type === "AMOUNT" ? v : amount * (v / 100);
    return Math.max(0, amount - deduction);
};

export const calculateDocumentTotals = (params: CalculationParams) => {
    let grossSubtotal = 0;      // Toplam ham tutar (iskonto öncesi)
    let totalLineDiscount = 0;  // Toplam satır iskontosu
    let totalOtvAmount = 0;     // Toplam ÖTV
    let totalOivAmount = 0;     // Toplam ÖİV
    let subtotalAfterLineDiscounts = 0;

    // ─── AŞAMA 1: Satır Bazlı Hesaplama (Yasal Vergi Matrahı Sırası) ───────────
    // Sıra: Ara Toplam → İskontolar → ÖTV → KDV Matrahı → KDV → ÖİV → Satır Toplamı
    const itemNets: { net: number; taxRate: number; otvAmount: number; oivAmount: number }[] = [];

    params.items.forEach((item) => {
        const qty = parseFloat(item.quantity?.toString() || "0");
        const price = parseFloat(item.unitPrice?.toString() || "0");
        const taxRate = parseFloat(item.taxRate?.toString() || "0");

        // 1. Ara Toplam (Miktar × Birim Fiyat)
        const baseAmount = qty * price;
        grossSubtotal += baseAmount;

        // 2. Satır İskontoları (Zincirleme)
        let netAfterDiscount = baseAmount;
        netAfterDiscount = applyDiscount(netAfterDiscount, item.discount1, item.discount1Type);
        netAfterDiscount = applyDiscount(netAfterDiscount, item.discount2, item.discount2Type);
        netAfterDiscount = applyDiscount(netAfterDiscount, item.discount3, item.discount3Type);

        totalLineDiscount += baseAmount - netAfterDiscount;
        subtotalAfterLineDiscounts += netAfterDiscount;

        // 3. ÖTV Tutarı (İskonto sonrası matrah üzerinden)
        const otvVal = parseFloat(item.otv?.toString() || "0");
        const otvAmount = otvVal > 0
            ? (item.otvType === "AMOUNT" ? otvVal : netAfterDiscount * (otvVal / 100))
            : 0;

        // 4. KDV Matrahı = Ara Toplam (iskonto sonrası) + ÖTV
        const vatBase = netAfterDiscount + otvAmount;

        // 5. ÖİV Tutarı (KDV Matrahı üzerinden)
        const oivVal = parseFloat(item.oiv?.toString() || "0");
        const oivAmount = oivVal > 0
            ? (item.oivType === "AMOUNT" ? oivVal : vatBase * (oivVal / 100))
            : 0;

        totalOtvAmount += otvAmount;
        totalOivAmount += oivAmount;

        itemNets.push({ net: netAfterDiscount, taxRate, otvAmount, oivAmount });
    });

    // ─── AŞAMA 2: Genel İskonto (Ara Toplam Üzerinden) ──────────────────────────
    const gDiscVal = parseFloat(params.generalDiscount?.toString() || "0");
    const gDiscType = params.generalDiscountType || "PERCENT";
    let generalDiscountAmount = 0;

    if (gDiscVal > 0) {
        generalDiscountAmount = gDiscType === "AMOUNT"
            ? gDiscVal
            : subtotalAfterLineDiscounts * (Math.min(gDiscVal, 100) / 100);
    }
    generalDiscountAmount = Math.min(generalDiscountAmount, subtotalAfterLineDiscounts);

    // ─── AŞAMA 3: KDV + ÖTV + ÖİV Hesaplama (Oransal Dağıtım) ─────────────────
    let vatTotal = 0;
    let netSubtotal = 0;
    const discountRatio = subtotalAfterLineDiscounts > 0
        ? (generalDiscountAmount / subtotalAfterLineDiscounts)
        : 0;

    itemNets.forEach(item => {
        // Genel indirim oranı satır bazında dağıtılır
        const finalItemNet = item.net * (1 - discountRatio);
        const finalOtvAmount = item.otvAmount * (1 - discountRatio);
        const finalOivAmount = item.oivAmount * (1 - discountRatio);
        const finalVatBase = finalItemNet + finalOtvAmount;

        netSubtotal += finalItemNet;
        vatTotal += finalVatBase * (item.taxRate / 100);
        totalOtvAmount += finalOtvAmount - item.otvAmount; // adjust for discount ratio
        totalOivAmount += finalOivAmount - item.oivAmount;
    });

    // ─── AŞAMA 4: Stopaj & Tevkifat ─────────────────────────────────────────────
    const wRate = parseFloat(params.withholdingRate?.toString() || "0");
    const withholdingAmount = netSubtotal * (wRate / 100);

    const tRate = parseInt(params.tevkifatRate?.toString() || "0", 10);
    const tevkifatAmount = vatTotal * (tRate / 10);

    // Genel Toplam = Net Matrah + ÖTV + KDV + ÖİV - Stopaj - Tevkifat
    const otvFinal = r2(totalOtvAmount);
    const oivFinal = r2(totalOivAmount);
    const grandTotal = netSubtotal + otvFinal + vatTotal + oivFinal - withholdingAmount - tevkifatAmount;

    return {
        subTotal: r2(grossSubtotal),
        discountTotal: r2(totalLineDiscount),
        generalDiscountAmount: r2(generalDiscountAmount),
        netTaxBase: r2(netSubtotal),
        otvTotal: otvFinal,
        oivTotal: oivFinal,
        taxTotal: r2(vatTotal),
        withholdingAmount: r2(withholdingAmount),
        tevkifatAmount: r2(tevkifatAmount),
        grandTotal: r2(grandTotal),
    };
};

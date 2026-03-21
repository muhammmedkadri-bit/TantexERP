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

// Vergi dökümü satırı (KDV, ÖTV, ÖİV)
export interface TaxDetail {
    rate: number;
    type: "PERCENT" | "AMOUNT";
    amount: number;
}

// Yuvarlama yardımcısı (2 ondalık)
export const r2 = (n: number) => Math.round(n * 100) / 100;

// Birim fiyatları standart formata çeviren yardımcı (varsayılan 2 hane, ancak uzunsa korur)
export const formatUnitPrice = (value: number | string | undefined | null): string => {
    if (value === undefined || value === null || value === "") return "";
    const num = typeof value === "string" ? parseFloat(value.replace(",", ".")) : value;
    if (isNaN(num)) return "";
    
    const str = num.toString();
    const parts = str.split(".");
    
    if (parts.length > 1 && parts[1].length > 2) {
        return `${parts[0]},${parts[1]}`;
    }
    
    return num.toFixed(2).replace(".", ",");
};

// Satır iskonto yardımcısı
export const applyDiscount = (amount: number, value: number | "" | undefined, type: "PERCENT" | "AMOUNT" | undefined): number => {
    const v = Math.abs(parseFloat(value?.toString() || "0"));
    if (!v || isNaN(v)) return amount;
    const deduction = type === "AMOUNT" ? v : amount * (v / 100);
    return Math.max(0, amount - deduction);
};

// Map accumulator helper: toplam tutara ekle
const addToMap = (map: Map<string, TaxDetail>, key: string, rate: number, type: "PERCENT" | "AMOUNT", amount: number) => {
    if (!map.has(key)) {
        map.set(key, { rate, type, amount: 0 });
    }
    map.get(key)!.amount += amount;
};

export const calculateDocumentTotals = (params: CalculationParams & {
    generalDiscount2?: number | "";
    generalDiscount2Type?: "PERCENT" | "AMOUNT";
    generalDiscount3?: number | "";
    generalDiscount3Type?: "PERCENT" | "AMOUNT";
}) => {
    let rawSubTotal = 0;        // Tamamen hamliste fiyatı toplamı (hiçbir iskonto düşülmeden)
    let totalLineDiscount = 0;  // Satır iskontoları toplamı
    let subtotalAfterLineDiscounts = 0;

    // ─── AŞAMA 1: Satır Bazlı Ham Hesaplama ve Diziye Kaydetme (DRY) ───
    const processedItems: {
        rawBase: number;
        itemDiscountedBase: number;
        taxRate: number;
        otvVal: number;
        otvType: "PERCENT" | "AMOUNT";
        oivVal: number;
        oivType: "PERCENT" | "AMOUNT";
    }[] = [];

    params.items.forEach((item) => {
        const qty = parseFloat(item.quantity?.toString() || "0");
        const price = parseFloat(item.unitPrice?.toString() || "0");
        const taxRate = parseFloat(item.taxRate?.toString() || "0");

        // 1. Ara Toplam (Miktar × Birim Fiyat)
        const baseAmount = qty * price;
        rawSubTotal += baseAmount;

        // 2. Satır İskontoları (Zincirleme / Cascading)
        let netAfterDiscount = baseAmount;
        netAfterDiscount = applyDiscount(netAfterDiscount, item.discount1, item.discount1Type);
        netAfterDiscount = applyDiscount(netAfterDiscount, item.discount2, item.discount2Type);
        netAfterDiscount = applyDiscount(netAfterDiscount, item.discount3, item.discount3Type);

        totalLineDiscount += baseAmount - netAfterDiscount;
        subtotalAfterLineDiscounts += netAfterDiscount;

        processedItems.push({
            rawBase: baseAmount,
            itemDiscountedBase: netAfterDiscount,
            taxRate,
            otvVal: parseFloat(item.otv?.toString() || "0"),
            otvType: item.otvType || "PERCENT",
            oivVal: parseFloat(item.oiv?.toString() || "0"),
            oivType: item.oivType || "PERCENT",
        });
    });

    // ─── AŞAMA 2: Fatura Altı İskonto (Zincirleme / Cascading) ─────────
    let currentSubTotal = subtotalAfterLineDiscounts;

    currentSubTotal = applyDiscount(currentSubTotal, params.generalDiscount, params.generalDiscountType || "PERCENT");
    if (params.generalDiscount2 !== undefined) {
        currentSubTotal = applyDiscount(currentSubTotal, params.generalDiscount2, params.generalDiscount2Type || "PERCENT");
    }
    if (params.generalDiscount3 !== undefined) {
        currentSubTotal = applyDiscount(currentSubTotal, params.generalDiscount3, params.generalDiscount3Type || "PERCENT");
    }

    const invoiceDiscount = subtotalAfterLineDiscounts - currentSubTotal;

    // Orantısal Dağıtım Çarpanı
    const discountMultiplier = subtotalAfterLineDiscounts > 0
        ? currentSubTotal / subtotalAfterLineDiscounts
        : 1;

    // ─── AŞAMA 3: Nihai Matrah ve Vergi Hesaplama (Orantısal Dağıtım) ──
    // Breakdown haritaları: key = "<rate>_<type>"
    const taxMap = new Map<string, TaxDetail>();
    const otvMap = new Map<string, TaxDetail>();
    const oivMap = new Map<string, TaxDetail>();

    let finalNetTaxBase = 0;
    let totalOtvAmount = 0;
    let totalVatAmount = 0;
    let totalOivAmount = 0;

    processedItems.forEach(item => {
        // 1. Satırın iskontolu tutarını fatura altı iskonto çarpanıyla azalt (Nihai Kalem Matrahı)
        const finalItemBase = item.itemDiscountedBase * discountMultiplier;
        finalNetTaxBase += finalItemBase;

        // 2. ÖTV Hesaplaması
        const otvAmount = item.otvVal > 0
            ? (item.otvType === "AMOUNT" ? item.otvVal : finalItemBase * (item.otvVal / 100))
            : 0;
        totalOtvAmount += otvAmount;
        if (otvAmount > 0) {
            const otvKey = `${item.otvVal}_${item.otvType}`;
            addToMap(otvMap, otvKey, item.otvVal, item.otvType, otvAmount);
        }

        // 3. KDV Matrahı = Nihai Ara Toplam + ÖTV
        const vatBase = finalItemBase + otvAmount;

        // 4. KDV Tutarı (orana göre grupla)
        const vatAmount = vatBase * (item.taxRate / 100);
        totalVatAmount += vatAmount;
        if (vatAmount > 0 && item.taxRate > 0) {
            const taxKey = `${item.taxRate}_PERCENT`;
            addToMap(taxMap, taxKey, item.taxRate, "PERCENT", vatAmount);
        }

        // 5. ÖİV Tutarı (KDV Matrahı = vatBase üzerinden)
        const oivAmount = item.oivVal > 0
            ? (item.oivType === "AMOUNT" ? item.oivVal : vatBase * (item.oivVal / 100))
            : 0;
        totalOivAmount += oivAmount;
        if (oivAmount > 0) {
            const oivKey = `${item.oivVal}_${item.oivType}`;
            addToMap(oivMap, oivKey, item.oivVal, item.oivType, oivAmount);
        }
    });

    // Map → Düzgün sıralı dizi (rate artan sıra)
    const taxDetails: TaxDetail[] = Array.from(taxMap.values())
        .map(d => ({ ...d, amount: r2(d.amount) }))
        .sort((a, b) => a.rate - b.rate);
    const otvDetails: TaxDetail[] = Array.from(otvMap.values())
        .map(d => ({ ...d, amount: r2(d.amount) }))
        .sort((a, b) => a.rate - b.rate);
    const oivDetails: TaxDetail[] = Array.from(oivMap.values())
        .map(d => ({ ...d, amount: r2(d.amount) }))
        .sort((a, b) => a.rate - b.rate);

    // ─── AŞAMA 4: Stopaj & Tevkifat (Global Vergi Kesintileri) ────────
    const wRate = parseFloat(params.withholdingRate?.toString() || "0");
    const withholdingAmount = finalNetTaxBase * (wRate / 100);

    const tRate = parseInt(params.tevkifatRate?.toString() || "0", 10);
    // Tevkifat sadece KDV üzerinden hesaplanır
    const tevkifatAmount = totalVatAmount * (tRate / 10);

    // ─── GENEL TOPLAM HESAPLAMASI ─────────────────────────────────────
    // Formül: (İskontolu Matrah + ÖTV) + KDV + ÖİV - Stopaj - Tevkifat
    const grandTotal = finalNetTaxBase + totalOtvAmount + totalVatAmount + totalOivAmount - withholdingAmount - tevkifatAmount;

    return {
        // — Ham Değerler —
        subTotal: r2(rawSubTotal),               // Ham liste fiyatı (İskontosuz Ara Toplam)
        rawSubTotal: r2(rawSubTotal),             // Alias: Miktar*Fiyat toplamı, hiçbir iskonto düşülmeden
        lineDiscountTotal: r2(totalLineDiscount), // Sadece satır (kalem) iskontosu
        discountTotal: r2(totalLineDiscount + invoiceDiscount), // Tüm iskontolar (geriye dönük uyumluluk)
        generalDiscountAmount: r2(invoiceDiscount), // Sadece genel iskonto tutarı
        netTaxBase: r2(finalNetTaxBase),          // Brüt Toplam / Vergi Matrahı (KDV matrahı)
        // — Vergi Dökümü —
        taxDetails,   // KDV orana göre kırılım: [{ rate, type, amount }]
        otvDetails,   // ÖTV dökümü
        oivDetails,   // ÖİV dökümü
        // — Toplamlar —
        otvTotal: r2(totalOtvAmount),
        oivTotal: r2(totalOivAmount),
        taxTotal: r2(totalVatAmount),
        withholdingAmount: r2(withholdingAmount),
        tevkifatAmount: r2(tevkifatAmount),
        grandTotal: r2(grandTotal),
    };
};

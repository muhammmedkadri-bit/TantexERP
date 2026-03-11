export function formatCurrency(amount: number | string | null | undefined): string {
    if (amount === null || amount === undefined) return "-";

    const formatted = new Intl.NumberFormat("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(amount));

    return `${formatted} ₺`;
}

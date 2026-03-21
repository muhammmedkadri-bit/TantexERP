export function getPaymentThreshold(currency?: string | null): number {
    if (!currency) return 0.01;
    
    switch (currency.toUpperCase()) {
        case "TRY":
        case "USD":
        case "EUR":
        case "GBP":
            return 0.01;
        default:
            return 0.01; // Can be adjusted later for currencies with no cents like JPY
    }
}

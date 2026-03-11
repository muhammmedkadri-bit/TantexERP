import { getPriceLists } from "@/lib/actions/price-lists";
import { getDiscountPresets } from "@/lib/actions/discount-presets";
import { PriceListClient } from "./components/price-list-client";

export default async function PriceListsPage() {
    const [priceListResult, discountPresetsResult] = await Promise.all([
        getPriceLists(),
        getDiscountPresets(),
    ]);

    const priceLists = priceListResult.success ? priceListResult.data : [];
    const discountPresets = discountPresetsResult.success ? discountPresetsResult.data : [];
    const discountPresetsError = !discountPresetsResult.success ? discountPresetsResult.error : undefined;

    return (
        <PriceListClient
            data={priceLists as any}
            discountPresets={discountPresets as any}
            discountPresetsError={discountPresetsError}
        />
    );
}


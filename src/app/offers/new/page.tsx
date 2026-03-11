import { getContacts } from "@/lib/actions/contacts";
import { getProducts } from "@/lib/actions/products";
import { getPriceLists } from "@/lib/actions/price-lists";
import { previewNextDocumentNumber } from "@/lib/actions/numbering";
import { OfferForm } from "@/components/offers/offer-form";
import { Suspense } from "react";

export default async function NewOfferPage() {
    const [contacts, products, priceListsResult, initialOfferNumber] = await Promise.all([
        getContacts(),
        getProducts(),
        getPriceLists(),
        previewNextDocumentNumber("OFFER"),
    ]);

    const priceLists = priceListsResult.success ? (priceListsResult.data as any[]) : [];

    return (
        <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Suspense fallback={<div className="p-8 text-center text-muted-foreground w-full h-96 flex justify-center items-center">Form yükleniyor...</div>}>
                <OfferForm
                    contacts={contacts}
                    products={products}
                    priceLists={priceLists}
                    initialOfferNumber={initialOfferNumber}
                />
            </Suspense>
        </div>
    );
}

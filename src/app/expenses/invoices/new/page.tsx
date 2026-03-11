import { Suspense } from "react";
import { getContacts } from "@/lib/actions/contacts";
import { getProducts } from "@/lib/actions/products";
import { getWarehouses } from "@/lib/actions/warehouse";
import { PurchaseInvoiceForm } from "@/components/invoices/purchase-invoice-form";

import { getPriceLists } from "@/lib/actions/price-lists";
import { getDiscountPresets } from "@/lib/actions/discount-presets";
import { getAccounts } from "@/lib/actions/accounts";
import { getCategoriesByType } from "@/lib/actions/categories";
import { previewNextDocumentNumber } from "@/lib/actions/numbering";

export default async function NewPurchaseInvoicePage() {
    const [contacts, products, warehouses, priceListsResult, discountPresetsResult, accounts, salesCategories, personnelCategories, initialInvoiceNumber] = await Promise.all([
        getContacts(),
        getProducts(),
        getWarehouses(),
        getPriceLists(),
        getDiscountPresets(), // Gerçek DB verisi — PLACEHOLDER kaldırıldı
        getAccounts(),
        getCategoriesByType("EXPENSE"),
        getCategoriesByType("EMPLOYEE"),
        previewNextDocumentNumber("INVOICE"),
    ]);

    const priceLists = priceListsResult.success && priceListsResult.data ? priceListsResult.data : [];
    const discountPresets = discountPresetsResult.success && discountPresetsResult.data ? discountPresetsResult.data : [];

    const initialValues: any = {};

    return (
        <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Form Yükleniyor...</div>}>
                <PurchaseInvoiceForm
                    contacts={contacts}
                    products={products}
                    warehouses={warehouses}
                    accounts={accounts}
                    salesCategories={salesCategories}
                    personnelCategories={personnelCategories}
                    priceLists={priceLists}
                    discountPresets={discountPresets as any}
                    initialValues={initialValues}
                    initialInvoiceNumber={initialInvoiceNumber}
                />
            </Suspense>
        </div>
    );
}

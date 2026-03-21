import { getContacts } from "@/lib/actions/contacts";
import { getProducts } from "@/lib/actions/products";
import { getWarehouses } from "@/lib/actions/warehouse";
import { InvoiceForm } from "@/components/invoices/invoice-form";

import { getPriceLists } from "@/lib/actions/price-lists";
import { getOfferById } from "@/lib/actions/offers";
import { getAccounts } from "@/lib/actions/accounts";
import { getCategoriesByType } from "@/lib/actions/categories";
import { previewNextDocumentNumber } from "@/lib/actions/numbering";

interface PageProps {
    searchParams: { [key: string]: string | string[] | undefined };
}

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
    const [contacts, products, warehouses, priceListsResult, accounts, salesCategories, personnelCategories, initialInvoiceNumber] = await Promise.all([
        getContacts(),
        getProducts(),
        getWarehouses(),
        getPriceLists(),
        getAccounts(),
        getCategoriesByType("SALE"),
        getCategoriesByType("EMPLOYEE"),
        previewNextDocumentNumber("INVOICE"),
    ]);

    const priceLists = priceListsResult.success && priceListsResult.data ? priceListsResult.data : [];

    let initialValues: any = {};
    let relatedOfferId: string | undefined = undefined;

    // Check for Offer Conversion
    const params = await searchParams;
    const fromOfferId = params?.fromOfferId as string | undefined;

    if (fromOfferId) {
        const offer = await getOfferById(fromOfferId);
        if (offer && !("error" in offer)) {
            relatedOfferId = offer.id;

            // Map Offer Items to Invoice Items
            // 🚨 KRİTİK KURAL 3: warehouseId KESİNLİKLE boş bırakılacak! Tekliften gelse bile faturada seçtirilecek.
            const offerData: any = offer; // Bypass strict typing for items relation
            const mappedItems = offerData.items.map((item: any) => ({
                productId: item.productId,
                productName: item.product?.name || item.productName || "Ürün",
                quantity: item.quantity,
                unit: item.unit || "Adet",
                unitPrice: item.unitPrice,
                taxRate: item.taxRate,
                description: item.description || undefined,
                // İskontolar ve Vergiler kayıpsız aktarılacak
                discount1: item.discount1 || 0,
                discount1Type: item.discount1Type || "PERCENT",
                discount2: item.discount2 || 0,
                discount2Type: item.discount2Type || "PERCENT",
                discount3: item.discount3 || 0,
                discount3Type: item.discount3Type || "PERCENT",
                otv: item.otv || 0,
                otvType: item.otvType || "PERCENT",
                oiv: item.oiv || 0,
                oivType: item.oivType || "PERCENT",
                // Show toggles based on content
                showDisc1: Boolean(item.discount1 && Number(item.discount1) > 0),
                showDisc2: Boolean(item.discount2 && Number(item.discount2) > 0),
                showDisc3: Boolean(item.discount3 && Number(item.discount3) > 0),
                showDescription: Boolean(item.description && item.description.length > 0),
                showOtv: Boolean(item.otv && Number(item.otv) > 0),
                showOiv: Boolean(item.oiv && Number(item.oiv) > 0),
                // ZEYTİNYAĞI GİBİ ÜSTE ÇIKAN ZORUNLU BOŞ ALANLAR
                warehouseId: "",
                totalAmount: 0,
                taxAmount: 0,
            }));
            console.log("🛠️ DEBUG - RAW OFFER ITEM:", offerData.items);
            console.log("🛠️ DEBUG - MAPPED INVOICE ITEM:", mappedItems);

            // Map Offer to Invoice Form Values (Varsayılanlar ve Kopyalar)
            initialValues = {
                customerMode: "REGISTERED",
                contactId: offer.contactId,
                currency: offer.currency, // 1. KURAL
                priceListId: offer.priceListId || "default", // 1. KURAL
                title: offer.title ? `Teklif: ${offer.title}` : `Teklif No: ${offer.offerNumber}`, // 1. KURAL
                notes: offer.notes
                    ? `${offer.notes}\n\n(Bu fatura, ${offer.offerNumber} numaralı teklife istinaden oluşturulmuştur.)`
                    : `(Bu fatura, ${offer.offerNumber} numaralı teklife istinaden oluşturulmuştur.)`,

                // TEKLİFE BAĞLI FATURA NUMARASI: Atomik Numaratör Motorunun devreye
                // girmesi için burayı tamamen boş ("") bırakıyoruz. Böylece backend
                // faturayı oluştururken sıradaki "FAT-2026..." formatlı numarayı otomatik atayacak.
                invoiceNumber: "",

                // Kategori ve Personel (Zod için Çok Kritik!)
                salesCategoryId: (offer as any).salesCategoryId || "",
                personnelId: (offer as any).personnelId || "",

                // 4. KURAL: Alt toplamlar, Genel İskonto ve Stopajlar
                generalDiscount: offer.generalDiscount || "",
                generalDiscountType: offer.generalDiscountType || "PERCENT",
                tevkifatRate: offer.tevkifatRate || 0,
                withholdingRate: offer.withholdingRate || "",

                items: mappedItems, // 3. KURAL

                // 2. KURAL: Tarih ve Vade (Muhasebe Mantığı)
                date: new Date(), // Fatura düzenleme tarihi her zaman BUGÜN (O günün tarihi) olmalıdır.
                paymentTerms: offer.paymentTerms || "0",
                customDueDate: offer.paymentTerms === "custom" && offer.dueDate ? new Date(offer.dueDate) : undefined,

                // 6. KURAL: İşlem Durumları (Varsayılan)
                paymentStatus: "PENDING",
                stockMovement: "ALL",
            };
        }
    }

    return (
        <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
            <InvoiceForm
                contacts={contacts}
                products={products}
                warehouses={warehouses}
                accounts={accounts}
                salesCategories={salesCategories}
                personnelCategories={personnelCategories}
                priceLists={priceLists}
                initialValues={initialValues}
                relatedOfferId={relatedOfferId}
                initialInvoiceNumber={initialInvoiceNumber}
            />
        </div>
    );
}

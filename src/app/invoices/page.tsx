import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { InvoicesTable } from "@/components/invoices/invoices-table";
import { InvoiceStatusTabs } from "@/components/invoices/invoice-status-tabs";
import { InvoiceSearchBar } from "@/components/invoices/invoice-search-bar";
import { Button } from "@/components/ui/button";
import { AnimatedButton } from "@/components/ui/animated-button";
import { getInvoices } from "@/lib/actions/invoices";
import { getSalesCategories, getPersonnel } from "@/lib/actions/categories";
import { getAccounts } from "@/lib/actions/accounts";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function InvoicesPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const params = await searchParams;

    const status = typeof params?.status === "string" ? params.status : undefined;
    const search = typeof params?.q === "string" ? params.q : undefined;
    const category = typeof params?.category === "string" ? params.category : undefined;
    const personnel = typeof params?.personnel === "string" ? params.personnel : undefined;
    const startDate = typeof params?.startDate === "string" ? params.startDate : undefined;
    const endDate = typeof params?.endDate === "string" ? params.endDate : undefined;
    const currentPage = Math.max(1, Number(params?.page) || 1);
    const limit = 10;

    const [invoicesData, salesCategories, personnelList, accounts] = await Promise.all([
        getInvoices("SALE", {
            status,
            search,
            category,
            personnel,
            startDate,
            endDate,
            page: currentPage,
            limit: limit
        }),
        getSalesCategories(),
        getPersonnel(),
        getAccounts(),
    ]);

    const { invoices, totalPages } = invoicesData;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Satış Faturaları</h1>
                    <p className="text-muted-foreground">
                        Tüm satış faturalarınızı buradan yönetebilirsiniz.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <AnimatedButton label="Yeni Fatura Ekle" href="/invoices/new" variant="emerald-glass" />
                </div>
            </div>

            <Suspense fallback={<div className="h-96 flex items-center justify-center">Yükleniyor...</div>}>
                <InvoicesTable
                    invoices={invoices}
                    accounts={accounts}
                    salesCategories={salesCategories}
                    personnel={personnelList}
                />
            </Suspense>

            {totalPages > 1 && (
                <div className="flex justify-end mt-2">
                    <PaginationControls totalPages={totalPages} />
                </div>
            )}
        </div>
    );
}

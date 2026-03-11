import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PurchaseInvoicesTable } from "@/components/expenses/purchase-invoices-table";
import { Button } from "@/components/ui/button";
import { getInvoices } from "@/lib/actions/invoices";
import { getCategoriesByType } from "@/lib/actions/categories";
import { getAccounts } from "@/lib/actions/accounts";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ExpensesInvoicesPage({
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

    const [invoicesData, expenseCategories, personnelList, accounts] = await Promise.all([
        getInvoices("PURCHASE", {
            status,
            search,
            category,
            personnel,
            startDate,
            endDate,
            page: currentPage,
            limit: limit,
        }),
        getCategoriesByType("EXPENSE"),
        getCategoriesByType("EMPLOYEE"),
        getAccounts(),
    ]);

    const { invoices, totalPages } = invoicesData;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Alış Faturaları</h1>
                    <p className="text-muted-foreground">
                        Tüm alış faturalarınızı buradan yönetebilirsiniz.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button asChild size="lg" className="h-11 font-medium bg-zinc-900 hover:bg-zinc-800 text-white shadow-lg shadow-zinc-200/50 border-none transition-all duration-300">
                        <Link href="/expenses/invoices/new">
                            <Plus className="mr-2 h-4 w-4" /> Yeni Alış Faturası
                        </Link>
                    </Button>
                </div>
            </div>

            <Suspense fallback={<div className="h-96 flex items-center justify-center">Yükleniyor...</div>}>
                <PurchaseInvoicesTable
                    invoices={invoices}
                    accounts={accounts}
                    salesCategories={expenseCategories}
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

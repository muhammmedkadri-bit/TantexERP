import { Suspense } from "react";
import { AnimatedButton } from "@/components/ui/animated-button";
import { OffersTable } from "@/components/offers/offers-table";
import { getOffers } from "@/lib/actions/offers";
import { PaginationControls } from "@/components/ui/pagination-controls";

export default async function OffersPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const params = await searchParams;

    const status = typeof params?.status === "string" ? params.status : undefined;
    const search = typeof params?.q === "string" ? params.q : undefined;
    const currentPage = Math.max(1, Number(params?.page) || 1);
    const limit = 10;

    const offersData = await getOffers({ status, search, page: currentPage, limit });

    const { offers, totalPages } = offersData;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 text-zinc-900">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight">Teklifler</h1>
                    <p className="text-muted-foreground">
                        Tanımladığınız tüm teklifleri görüntüleyebilir ve yönetebilirsiniz.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <AnimatedButton label="Yeni Teklif Ekle" href="/offers/new" variant="blue-glass" />
                </div>
            </div>

            <Suspense fallback={<div className="h-96 flex items-center justify-center">Yükleniyor...</div>}>
                <OffersTable offers={offers} />
            </Suspense>

            {totalPages > 1 && (
                <div className="flex justify-end mt-2">
                    <PaginationControls totalPages={totalPages} />
                </div>
            )}
        </div>
    );
}

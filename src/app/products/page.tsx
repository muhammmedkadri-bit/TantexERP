import { getProducts } from "@/lib/actions/products";
import { getWarehouses } from "@/lib/actions/warehouse";
import { ProductsTable } from "@/components/products/products-table";
import { AddProductSheet } from "@/components/products/add-product-sheet";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default async function ProductsPage() {
    const products = await getProducts();
    const warehouses = await getWarehouses();

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Ürün ve Hizmetler</h2>
                    <p className="text-muted-foreground">
                        Sattığınız ürünleri ve verdiğiniz hizmetleri buradan yönetebilirsiniz.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                    <Button variant="outline" disabled>
                        Stok Güncelle
                    </Button>
                    <AddProductSheet warehouses={warehouses} />
                </div>
            </div>

            <Suspense fallback={<ProductsLoading />}>
                <ProductsTable products={products} />
            </Suspense>
        </div>
    );
}

function ProductsLoading() {
    return (
        <div className="space-y-4">
            <div className="flex justify-between">
                <Skeleton className="h-10 w-full sm:max-w-xs" />
            </div>
            <div className="rounded-xl border border-border/50 h-[400px]">
                <div className="p-4 border-b border-border/50 flex gap-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} className="h-4 flex-1" />
                    ))}
                </div>
                {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="p-4 flex gap-4 border-b border-border/10">
                        {[1, 2, 3, 4, 5].map((j) => (
                            <Skeleton key={j} className="h-4 flex-1" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

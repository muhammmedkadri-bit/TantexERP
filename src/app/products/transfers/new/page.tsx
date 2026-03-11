import { TransferForm } from "@/components/transfers/transfer-form";
import { getWarehouses } from "@/lib/actions/warehouse";
import { getProducts } from "@/lib/actions/products";
import { Badge } from "@/components/ui/badge";

export default async function NewTransferPage() {
    // 1. Fetch Warehouses for selectors
    const warehousesData = await getWarehouses();
    const warehouses = warehousesData.map((w: any) => ({
        id: w.id,
        name: w.name
    }));

    // 2. Fetch Products for selector
    // getProducts returns detailed serialized objects. simplifying for prompt.
    const productsData = await getProducts();
    const products = productsData.map((p: any) => ({
        id: p.id,
        name: p.name,
        sku: p.sku || "-"
    }));

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Yeni Transfer</h1>
                <Badge variant="outline">Stok Hareketi</Badge>
            </div>

            <TransferForm warehouses={warehouses} products={products} />
        </div>
    );
}

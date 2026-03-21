import { getWarehouseDetails, getWarehouses } from "@/lib/actions/warehouse";
import { WarehouseDetailClient } from "@/components/warehouses/warehouse-detail-client";

export default async function WarehouseDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [warehouse, allWarehouses] = await Promise.all([
        getWarehouseDetails(id),
        getWarehouses(),
    ]);

    if (!warehouse) {
        return <div className="p-6">Depo bulunamadı.</div>;
    }

    // Filter out the current warehouse so transfer target list only shows others
    const otherWarehouses = allWarehouses.filter((w: any) => w.id !== id);

    return (
        <WarehouseDetailClient
            warehouse={warehouse}
            totalWarehouses={allWarehouses.length}
            otherWarehouses={otherWarehouses}
        />
    );
}

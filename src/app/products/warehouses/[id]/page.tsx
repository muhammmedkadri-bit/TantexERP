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

    const totalWarehouses = allWarehouses.length;

    return <WarehouseDetailClient warehouse={warehouse} totalWarehouses={totalWarehouses} />;
}

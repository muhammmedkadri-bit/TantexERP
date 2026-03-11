import { getPriceList } from "@/lib/actions/price-lists";
import { getProducts } from "@/lib/actions/products";
import { PriceListDetailClient } from "./price-list-detail-client";
import { notFound } from "next/navigation";

interface PriceListDetailPageProps {
    params: Promise<{
        id: string;
    }>;
}

export default async function PriceListDetailPage({ params }: PriceListDetailPageProps) {
    const { id } = await params;
    const [priceListResult, products] = await Promise.all([
        getPriceList(id),
        getProducts(), // We need products to add them to the list
    ]);

    if (!priceListResult.success || !priceListResult.data) {
        notFound();
    }

    // Passing serialized data
    return <PriceListDetailClient priceList={priceListResult.data} products={products} />;
}

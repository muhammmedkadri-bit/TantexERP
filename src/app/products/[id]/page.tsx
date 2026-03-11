import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Package, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";

import { getProduct } from "@/lib/actions/products";
import { getProductStats, getProductStockHistory } from "@/lib/actions/stock";
import { StockHistoryTable } from "@/components/products/product-detail/stock-history-table";
import { StockAdjustmentDialog } from "@/components/products/product-detail/stock-adjustment-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface ProductDetailPageProps {
    params: Promise<{
        id: string;
    }>;
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
    const { id } = await params;
    const product = await getProduct(id);

    if (!product) {
        notFound();
    }

    const stats = await getProductStats(id);
    const history = await getProductStockHistory(id);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <Package className="h-8 w-8 text-primary" />
                        {product.name}
                    </h1>
                    <div className="flex items-center gap-4 mt-2 text-muted-foreground">
                        <span>SKU: {product.sku || "-"}</span>
                        <span>•</span>
                        <span>Barkod: {product.barcode || "-"}</span>
                        <span>•</span>
                        <span className="bg-muted px-2 py-0.5 rounded text-xs font-medium text-foreground">
                            {product.unit}
                        </span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <StockAdjustmentDialog productId={product.id} productName={product.name} />
                </div>
            </div>

            <Separator />

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Mevcut Stok</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.currentStock || 0}</div>
                        <p className="text-xs text-muted-foreground">
                            {product.unit} stokta
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Satılan</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.totalSold || 0}</div>
                        <p className="text-xs text-muted-foreground">
                            Toplam çıkış miktarı
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Satış Fiyatı</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatCurrency(Number(product.sellingPrice))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            KDV Dahil: {formatCurrency(Number(product.sellingPrice) * (1 + Number(product.taxRate) / 100))}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Alış Fiyatı</CardTitle>
                        <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {product.purchasePrice ? formatCurrency(Number(product.purchasePrice)) : "-"}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Son alış maliyeti
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Stock History Table */}
            <div className="space-y-4">
                <StockHistoryTable movements={Array.isArray(history) ? history : []} />
            </div>
        </div>
    );
}

import prisma from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { DollarSign, Package, TrendingUp, Wallet } from "lucide-react"

export const dynamic = "force-dynamic";

export default async function StockReportsPage() {
    const products = await prisma.product.findMany({
        orderBy: {
            name: 'asc'
        }
    })

    // KPI Calculations
    let totalStockCount = 0;
    let totalStockCost = 0;
    let totalSalesValue = 0;

    const reportData = products.map(product => {
        const quantity = Number(product.stock) || 0;
        const purchasePrice = Number(product.purchasePrice) || 0;
        const sellingPrice = Number(product.sellingPrice) || 0;

        const costValue = quantity * purchasePrice;
        const salesValue = quantity * sellingPrice;
        const potentialProfit = salesValue - costValue;

        // Only add to totals actual value (even if stock is negative mathematically, 
        // usually we report absolute or net. Here we sum strictly).
        // If stock is negative, it reduces the asset value (liability).
        totalStockCount += quantity;
        totalStockCost += costValue;
        totalSalesValue += salesValue;

        return {
            id: product.id,
            name: product.name,
            sku: product.sku,
            unit: product.unit,
            quantity,
            purchasePrice,
            sellingPrice,
            costValue,
            salesValue,
            potentialProfit
        }
    }).sort((a, b) => b.costValue - a.costValue); // Sort by highest cost value held

    const potentialNetProfit = totalSalesValue - totalStockCost;

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value)
    }

    const formatNumber = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            maximumFractionDigits: 2
        }).format(value)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Stok Değer Raporu</h1>
                    <p className="text-muted-foreground">Envanterin güncel mali durumu ve kârlılık projeksiyonu.</p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Stok Adedi</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatNumber(totalStockCount)}</div>
                        <p className="text-xs text-muted-foreground">
                            Tüm ürünlerin toplam miktarı
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Stok Maliyeti</CardTitle>
                        <Wallet className="h-4 w-4 text-orange-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">{formatCurrency(totalStockCost)}</div>
                        <p className="text-xs text-muted-foreground">
                            Depodaki malın alış maliyeti
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Satış Değeri</CardTitle>
                        <DollarSign className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">{formatCurrency(totalSalesValue)}</div>
                        <p className="text-xs text-muted-foreground">
                            Tahmini toplam ciro
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Tahmini Net Kâr</CardTitle>
                        <TrendingUp className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{formatCurrency(potentialNetProfit)}</div>
                        <p className="text-xs text-muted-foreground">
                            Satış Değeri - Stok Maliyeti
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Detailed Table */}
            <div className="rounded-xl border border-border/50 bg-white overflow-hidden shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead className="w-[30%]">Ürün Adı / SKU</TableHead>
                            <TableHead className="text-right">Mevcut Stok</TableHead>
                            <TableHead className="text-right">Birim Alış</TableHead>
                            <TableHead className="text-right">Birim Satış</TableHead>
                            <TableHead className="text-right font-bold text-orange-700 bg-orange-50/50">Toplam Maliyet</TableHead>
                            <TableHead className="text-right font-semibold text-blue-700 bg-blue-50/50">Top. Satış Değeri</TableHead>
                            <TableHead className="text-right font-bold text-green-700 bg-green-50/50">Potansiyel Kâr</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {reportData.length > 0 ? (
                            reportData.map((item) => (
                                <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                                    <TableCell>
                                        <div className="font-medium text-foreground">{item.name}</div>
                                        <div className="text-xs text-muted-foreground">{item.sku}</div>
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        {formatNumber(item.quantity)} <span className="text-xs text-muted-foreground font-normal">{item.unit}</span>
                                    </TableCell>
                                    <TableCell className="text-right text-muted-foreground">{formatCurrency(item.purchasePrice)}</TableCell>
                                    <TableCell className="text-right text-muted-foreground">{formatCurrency(item.sellingPrice)}</TableCell>
                                    <TableCell className="text-right font-bold text-orange-700 bg-orange-50/30">
                                        {formatCurrency(item.costValue)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold text-blue-700 bg-blue-50/30">
                                        {formatCurrency(item.salesValue)}
                                    </TableCell>
                                    <TableCell className="text-right font-bold text-green-700 bg-green-50/30">
                                        {formatCurrency(item.potentialProfit)}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <Package className="h-8 w-8 opacity-20" />
                                        <p>Henüz raporlanacak stok verisi bulunmuyor.</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Package, Coins, MapPin } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { EditWarehouseDialog } from "@/components/warehouses/edit-warehouse-dialog";

interface WarehouseStock {
    id: string;
    productName: string;
    sku: string;
    quantity: number;
    unit: string;
    purchasePrice: number;
    totalValue: number;
}

interface WarehouseDetailClientProps {
    warehouse: {
        id: string;
        name: string;
        address?: string | null;
        totalProducts: number;
        totalQuantity: number;
        totalValue: number;
        stocks: WarehouseStock[];
    };
    totalWarehouses: number;
}

export function WarehouseDetailClient({ warehouse, totalWarehouses }: WarehouseDetailClientProps) {
    const formatCurrency = (value: number) =>
        new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold tracking-tight">{warehouse.name}</h1>
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            Aktif
                        </Badge>
                    </div>
                    <EditWarehouseDialog warehouse={warehouse} totalWarehouses={totalWarehouses} />
                </div>
                <div className="flex items-center text-muted-foreground">
                    <MapPin className="mr-1 h-4 w-4" />
                    {warehouse.address || "Adres belirtilmemiş"}
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Ürün Çeşidi</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{warehouse.totalProducts}</div>
                        <p className="text-xs text-muted-foreground">Farklı barkod sayısı</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Stok Adedi</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{warehouse.totalQuantity}</div>
                        <p className="text-xs text-muted-foreground">Adet/Koli toplamı</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Toplam Depo Değeri</CardTitle>
                        <Coins className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-primary">
                            {formatCurrency(warehouse.totalValue)}
                        </div>
                        <p className="text-xs text-muted-foreground">Alış fiyatı üzerinden</p>
                    </CardContent>
                </Card>
            </div>

            {/* Search */}
            <div className="flex w-full max-w-sm items-center space-x-2">
                <Input type="text" placeholder="Ürün ara..." className="h-9" disabled />
            </div>

            {/* Stock Table */}
            <div className="rounded-xl border border-border/50 bg-white overflow-hidden">
                <Table className="table-fixed">
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead>Ürün Adı / SKU</TableHead>
                            <TableHead className="text-right">Mevcut Stok</TableHead>
                            <TableHead className="text-right">Birim Alış</TableHead>
                            <TableHead className="text-right">Toplam Değer</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {warehouse.stocks.length > 0 ? (
                            warehouse.stocks.map((stock) => (
                                <TableRow key={stock.id} className="hover:bg-muted/30">
                                    <TableCell className="font-medium">
                                        <div>{stock.productName}</div>
                                        <div className="text-xs text-muted-foreground">{stock.sku}</div>
                                    </TableCell>
                                    <TableCell className="text-right font-bold">
                                        {stock.quantity}{" "}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            {stock.unit}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right text-muted-foreground">
                                        {formatCurrency(stock.purchasePrice)}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        {formatCurrency(stock.totalValue)}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                                    Depoda henüz ürün bulunmuyor.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

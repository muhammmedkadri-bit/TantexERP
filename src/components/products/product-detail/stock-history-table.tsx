"use client";

import { Info } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StockHistoryTableProps {
    movements: any[];
}

export function StockHistoryTable({ movements }: StockHistoryTableProps) {
    if (movements.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Stok Geçmişi</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                        <Info className="h-8 w-8 mb-4 opacity-50" />
                        <p>Bu ürün için henüz stok hareketi bulunmuyor.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const getBadgeVariant = (type: string) => {
        switch (type) {
            case "IN":
                return "success"; // Green
            case "OUT":
                return "destructive"; // Red
            case "ADJUSTMENT_IN":
                return "info"; // Blue
            case "ADJUSTMENT_OUT":
                return "warning"; // Orange
            default:
                return "secondary";
        }
    };

    const getBadgeLabel = (type: string) => {
        switch (type) {
            case "IN":
                return "Giriş (Alış)";
            case "OUT":
                return "Çıkış (Satış)";
            case "ADJUSTMENT_IN":
                return "Düzeltme (+)";
            case "ADJUSTMENT_OUT":
                return "Düzeltme (-)";
            default:
                return type;
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Stok Hareketleri</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="border rounded-lg">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tarih</TableHead>
                                <TableHead>İşlem Tipi</TableHead>
                                <TableHead>Miktar</TableHead>
                                <TableHead>Açıklama / Belge</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {movements.map((movement) => (
                                <TableRow key={movement.id}>
                                    <TableCell>
                                        {format(new Date(movement.date), "d MMM yyyy, HH:mm", { locale: tr })}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={getBadgeVariant(movement.type) as any}>
                                            {getBadgeLabel(movement.type)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className={`font-semibold ${movement.type.includes("OUT") ? "text-red-600" : "text-green-600"
                                        }`}>
                                        {movement.type.includes("OUT") ? "-" : "+"}
                                        {Number(movement.quantity)}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {movement.description || movement.invoice?.invoiceNumber || "-"}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}

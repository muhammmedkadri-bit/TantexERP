import prisma from "@/lib/prisma"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { tr } from "date-fns/locale"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"

export default async function StockHistoryPage() {
    const movements = await prisma.stockMovement.findMany({
        include: {
            product: true,
            contact: true,
            warehouse: true,
            invoice: true,
        },
        orderBy: {
            date: 'desc'
        }
    })

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Stok Hareket Geçmişi</h1>
                    <p className="text-muted-foreground">Tüm giriş, çıkış ve iade işlemleri.</p>
                </div>
            </div>

            <div className="rounded-xl border border-border/50 bg-white overflow-hidden">
                <Table className="table-fixed">
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead className="w-[120px]">Tarih</TableHead>
                            <TableHead className="w-[100px]">İşlem Tipi</TableHead>
                            <TableHead>Ürün</TableHead>
                            <TableHead>Cari (Kişi)</TableHead>
                            <TableHead className="w-[100px] text-right">Miktar</TableHead>
                            <TableHead className="w-[120px] text-right">Birim Fiyat</TableHead>
                            <TableHead className="w-[120px] text-right">Toplam</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {movements.length > 0 ? (
                            movements.map((movement) => {
                                const isIncoming =
                                    movement.type === "IN" ||
                                    movement.type === "ADJUSTMENT_IN" ||
                                    movement.type === "TRANSFER_IN";

                                const quantity = Number(movement.quantity);
                                // Calculating unit price and total if available from invoice or product snapshot?
                                // InventoryMovement doesn't usually store price directly unless I added it?
                                // Check schema: InventoryMovement has id, date, quantity, type, productId, warehouseId, contactId, invoiceId, description.
                                // It DOES NOT have price.
                                // We might need to fetch price from related invoice item or product current price if no invoice (fallback).
                                // For now, I will use product.sellingPrice or purchasePrice based on type as approximation if not linked to invoice item.
                                // Ideally, StockMovement should store value, but schema didn't have it.
                                // I will use 0 or "N/A" if cannot determine, or fetch simplisticly.

                                const price = Number(isIncoming ? movement.product.purchasePrice : movement.product.sellingPrice) || 0;
                                const total = price * quantity;

                                return (
                                    <TableRow key={movement.id} className="hover:bg-muted/30">
                                        <TableCell className="font-medium">
                                            {format(new Date(movement.date), "d MMM yyyy", { locale: tr })}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={isIncoming ? "default" : "destructive"}>
                                                {isIncoming ? "Giriş" : "Çıkış"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{movement.product.name}</TableCell>
                                        <TableCell>{movement.contact?.name || "-"}</TableCell>
                                        <TableCell className={`text-right font-bold ${isIncoming ? "text-green-600" : "text-red-600"}`}>
                                            {isIncoming ? "+" : "-"}{quantity} {movement.product.unit}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(price)}
                                        </TableCell>
                                        <TableCell className="text-right font-medium">
                                            {formatCurrency(total)}
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                    Henüz stok hareketi bulunmuyor.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

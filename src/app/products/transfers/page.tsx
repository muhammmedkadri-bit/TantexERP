import { getTransfers } from "@/lib/actions/transfer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight, Calendar, MapPin, Plus, Package } from "lucide-react";
import Link from "next/link";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default async function TransfersPage() {
    const transfers = await getTransfers();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Transferler</h1>
                    <p className="text-muted-foreground">Depolar arası stok hareketleri ve sevkiyat geçmişi.</p>
                </div>
                <Button asChild>
                    <Link href="/products/transfers/new">
                        <Plus className="mr-2 h-4 w-4" />
                        Yeni Transfer
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border border-border/50 bg-white overflow-hidden">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead className="w-[150px]">Tarih</TableHead>
                            <TableHead>Kaynak Depo</TableHead>
                            <TableHead>Hedef Depo</TableHead>
                            <TableHead>İçerik</TableHead>
                            <TableHead>Açıklama</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transfers.length > 0 ? (
                            transfers.map((transfer: any) => (
                                <TableRow key={transfer.id} className="hover:bg-muted/30">
                                    <TableCell className="font-medium">
                                        <div className="flex items-center">
                                            <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                                            {format(new Date(transfer.date), "d MMM yyyy", { locale: tr })}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center text-red-600/80">
                                            <MapPin className="mr-1 h-3 w-3" />
                                            {transfer.sourceWarehouse.name}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center text-green-600/80">
                                            <MapPin className="mr-1 h-3 w-3" />
                                            {transfer.targetWarehouse.name}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs font-semibold text-muted-foreground">
                                                {transfer.items.length} Çeşit Ürün
                                            </span>
                                            <div className="text-xs text-muted-foreground line-clamp-1">
                                                {transfer.items.map((i: any) => i.product.name).join(", ")}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {transfer.description || "-"}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                                    <div className="flex flex-col items-center justify-center">
                                        <ArrowLeftRight className="h-8 w-8 mb-2 opacity-20" />
                                        Henüz transfer işlemi yapılmamış.
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

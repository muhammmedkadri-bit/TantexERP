"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Trash2, PackagePlus, FileDown } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deletePriceListItem, addAllProductsToList } from "@/lib/actions/price-lists";
import { AddItemForm } from "@/components/price-lists/add-item-form";

interface PriceListDetailClientProps {
    priceList: any;
    products: any[];
}

export function PriceListDetailClient({ priceList, products }: PriceListDetailClientProps) {
    const router = useRouter();
    const [isBulkAdding, setIsBulkAdding] = useState(false);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value);
    };

    const handleBulkAdd = async () => {
        setIsBulkAdding(true);
        try {
            const result = await addAllProductsToList(priceList.id);
            if (result.success) {
                toast.success(result.message);
                router.refresh();
            } else {
                toast.error(result.error);
            }
        } catch (error) {
            console.error("Bulk add error:", error);
            toast.error("İşlem başarısız.");
        } finally {
            setIsBulkAdding(false);
        }
    };

    const handleDownloadPDF = () => {
        const doc = new jsPDF();

        // Add Turkish font support if possible, otherwise use standard
        // doc.setFont("helvetica", "normal"); 

        doc.setFontSize(18);
        doc.text(priceList.name, 14, 20);

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}`, 14, 28);

        const tableData = priceList.items.map((item: any) => [
            item.product.name,
            item.product.sku || "-",
            formatCurrency(item.price)
        ]);

        autoTable(doc, {
            startY: 35,
            head: [['Ürün Adı', 'SKU', 'Fiyat']],
            body: tableData,
            styles: { font: "helvetica", fontSize: 10 }, // Basic font for now
            headStyles: { fillColor: [41, 128, 185] },
        });

        doc.save(`${priceList.name.replace(/\s+/g, "_")}_Katalog.pdf`);
        toast.success("PDF kataloğu indirildi.");
    };

    const handleDeleteItem = async (itemId: string) => {
        const result = await deletePriceListItem(itemId, priceList.id);
        if (result.success) {
            toast.success("Fiyat silindi.");
            router.refresh();
        } else {
            toast.error(result.error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{priceList.name}</h1>
                        <p className="text-muted-foreground">
                            {priceList.type === "FIXED"
                                ? "Sabit fiyat listesi içerik yönetimi."
                                : `Dinamik Liste (${priceList.adjustmentRate}%). İstisnaları yönetebilirsiniz.`}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handleDownloadPDF}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Katalog (PDF)
                    </Button>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" disabled={isBulkAdding}>
                                <PackagePlus className="mr-2 h-4 w-4" />
                                {isBulkAdding ? "Ekleniyor..." : "Tüm Ürünleri Ekle"}
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Tüm Ürünleri Ekle?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Sistemdeki aktif tüm ürünler bu listeye eklenecek veya fiyatları güncellenecek.
                                    Bu işlem biraz zaman alabilir.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>İptal</AlertDialogCancel>
                                <AlertDialogAction onClick={handleBulkAdd}>Onayla</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>

            <div className="space-y-6">
                {/* Add Item Form (Full Width) */}
                <AddItemForm priceListId={priceList.id} products={products} />

                {/* Items List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Tanımlı Fiyatlar ({priceList.items.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Ürün Adı</TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead className="text-right">Standart Fiyat</TableHead>
                                    <TableHead className="text-right">Liste Fiyatı</TableHead>
                                    <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {priceList.items.length > 0 ? (
                                    priceList.items.map((item: any) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">{item.product.name}</TableCell>
                                            <TableCell className="text-muted-foreground font-mono text-xs">{item.product.sku}</TableCell>
                                            <TableCell className="text-right text-muted-foreground line-through decoration-red-300">
                                                {formatCurrency(item.product.sellingPrice)}
                                            </TableCell>
                                            <TableCell className="text-right font-bold text-emerald-600">
                                                {formatCurrency(item.price)}
                                            </TableCell>
                                            <TableCell>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon">
                                                            <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Bu fiyatı silmek istiyor musunuz?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Bu işlem geri alınamaz. Liste fiyatı silinecek ve ürün varsayılan fiyattan satılacaktır.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>İptal</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteItem(item.id)}>Sil</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            Bu listede özel fiyat tanımlanmamış.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

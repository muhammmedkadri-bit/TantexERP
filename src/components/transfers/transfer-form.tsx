"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { CalendarIcon, Trash2, Plus, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createTransfer } from "@/lib/actions/transfer";
import { getWarehouseStock } from "@/lib/actions/warehouse";
import { toast } from "sonner";

interface TransferFormProps {
    warehouses: { id: string; name: string }[];
    products: { id: string; name: string; sku: string }[];
}

interface TransferItem {
    productId: string;
    productName: string;
    productSku: string;
    quantity: number;
}

export function TransferForm({ warehouses, products }: TransferFormProps) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [date, setDate] = useState<Date>(new Date());

    // Form States
    const [sourceId, setSourceId] = useState("");
    const [targetId, setTargetId] = useState("");
    const [description, setDescription] = useState("");

    // Item Entry States
    const [selectedProductId, setSelectedProductId] = useState("");
    const [quantity, setQuantity] = useState("");
    const [transferItems, setTransferItems] = useState<TransferItem[]>([]);

    // Live Stock Check
    const [currentStock, setCurrentStock] = useState<number | null>(null);
    const [isCheckingStock, setIsCheckingStock] = useState(false);

    // Effect: Check stock when Source or Product changes
    useEffect(() => {
        if (sourceId && selectedProductId) {
            setIsCheckingStock(true);
            getWarehouseStock(sourceId, selectedProductId)
                .then(stock => {
                    setCurrentStock(stock);
                    setIsCheckingStock(false);
                })
                .catch(() => {
                    setCurrentStock(0);
                    setIsCheckingStock(false);
                });
        } else {
            setCurrentStock(null);
        }
    }, [sourceId, selectedProductId]);

    const handleAddItem = () => {
        if (!selectedProductId || !quantity) return;

        const qty = Number(quantity);
        if (isNaN(qty) || qty <= 0) {
            toast.error("Geçerli bir miktar giriniz");
            return;
        }

        const product = products.find(p => p.id === selectedProductId);
        if (!product) return;

        // Validation: Check if sending more than available?
        // Let's warn but maybe allow? Or block?
        // User request: "Kullanıcı o depoda olandan fazlasını transfer etmeye çalışırsa uyarı ver."
        if (currentStock !== null && qty > currentStock) {
            toast.warning("Dikkat: Mevcut stoktan daha fazla transfer ediyorsunuz!");
            // We allow it but with warning, as sometimes DB is behind reality.
        }

        // Check if already in list
        if (transferItems.some(i => i.productId === selectedProductId)) {
            toast.error("Bu ürün zaten listede var");
            return;
        }

        setTransferItems([...transferItems, {
            productId: product.id,
            productName: product.name,
            productSku: product.sku,
            quantity: qty
        }]);

        // Reset item inputs
        setSelectedProductId("");
        setQuantity("");
        setCurrentStock(null);
    };

    const handleRemoveItem = (index: number) => {
        const newItems = [...transferItems];
        newItems.splice(index, 1);
        setTransferItems(newItems);
    };

    const handleSubmit = async () => {
        if (!sourceId || !targetId) {
            toast.error("Kaynak ve hedef depo seçilmelidir");
            return;
        }
        if (sourceId === targetId) {
            toast.error("Kaynak ve hedef depo aynı olamaz");
            return;
        }
        if (transferItems.length === 0) {
            toast.error("En az bir ürün eklemelisiniz");
            return;
        }

        setIsLoading(true);

        const result = await createTransfer({
            sourceWarehouseId: sourceId,
            targetWarehouseId: targetId,
            date,
            description,
            items: transferItems.map(i => ({
                productId: i.productId,
                quantity: i.quantity
            }))
        });

        if (result.error) {
            toast.error(typeof result.error === "string" ? result.error : "Hata oluştu");
        } else {
            toast.success("Transfer işlemi başarıyla tamamlandı");
            router.push("/products/transfers");
        }

        setIsLoading(false);
    };

    return (
        <div className="grid gap-6 md:grid-cols-[1fr_350px]">
            {/* Left Column: Main Form */}
            <div className="space-y-6">
                <Card>
                    <CardContent className="p-6 grid gap-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Kaynak Depo (Nereden?)</Label>
                                <Select value={sourceId} onValueChange={setSourceId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seçiniz..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {warehouses.map(w => (
                                            <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Hedef Depo (Nereye?)</Label>
                                <Select value={targetId} onValueChange={setTargetId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seçiniz..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {warehouses.map(w => (
                                            <SelectItem key={w.id} value={w.id} disabled={w.id === sourceId}>{w.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Transfer Tarihi</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant={"outline"}
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !date && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {date ? format(date, "d MMMM yyyy", { locale: tr }) : <span>Tarih seçin</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={date}
                                        onSelect={(d) => d && setDate(d)}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label>Açıklama</Label>
                            <Textarea
                                placeholder="Sevkiyat notu, plaka no vb."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Ürün</TableHead>
                                    <TableHead className="text-right">Miktar</TableHead>
                                    <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {transferItems.length > 0 ? (
                                    transferItems.map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>
                                                <div className="font-medium">{item.productName}</div>
                                                <div className="text-xs text-muted-foreground">{item.productSku}</div>
                                            </TableCell>
                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(index)} className="h-8 w-8 text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                            Transfer edilecek ürünleri sağ taraftan ekleyin.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <div className="flex justify-end">
                    <Button size="lg" onClick={handleSubmit} disabled={isLoading || transferItems.length === 0}>
                        {isLoading ? "İşleniyor..." : "Transferi Tamamla"}
                    </Button>
                </div>
            </div>

            {/* Right Column: Item Selector */}
            <div className="space-y-6">
                <Card className="h-full border-dashed shadow-none bg-muted/20">
                    <CardContent className="p-6 space-y-4">
                        <h3 className="font-semibold flex items-center">
                            <Plus className="mr-2 h-4 w-4" /> Ürün Ekle
                        </h3>

                        <div className="space-y-2">
                            <Label>Ürün Seçimi</Label>
                            <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Ürün Ara..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {products.map(p => (
                                        <SelectItem key={p.id} value={p.id}>
                                            {p.name} ({p.sku})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Live Stock Display */}
                        {sourceId && selectedProductId && (
                            <div className={cn(
                                "rounded-lg p-3 text-sm border transition-colors",
                                currentStock === null ? "opacity-50" : "opacity-100",
                                (currentStock || 0) > 0 ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-700"
                            )}>
                                <div className="font-medium flex justify-between">
                                    <span>Mevcut Stok:</span>
                                    <span>{currentStock !== null ? currentStock : "..."}</span>
                                </div>
                                <div className="text-xs opacity-80 mt-1">
                                    Seçili kaynak depoda
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Transfer Miktarı</Label>
                            <Input
                                type="number"
                                min="1"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                disabled={!selectedProductId}
                            />
                        </div>

                        <Button className="w-full" variant="secondary" onClick={handleAddItem} disabled={!selectedProductId || !quantity}>
                            Listeye Ekle
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

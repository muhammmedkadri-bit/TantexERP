"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { EditWarehouseDialog } from "@/components/warehouses/edit-warehouse-dialog";
import {
    Package,
    Coins,
    MapPin,
    Search,
    AlertTriangle,
    XCircle,
    LayoutList,
    TrendingDown,
    ChevronUp,
    ChevronDown,
    ChevronsUpDown,
    MoreHorizontal,
    ClipboardList,
    ArrowLeftRight,
    Loader2,
} from "lucide-react";
import { adjustStock, transferStock } from "@/lib/actions/warehouse";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface WarehouseStock {
    id: string;
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unit: string;
    purchasePrice: number;
    taxRate: number;
    totalValue: number;
}

interface OtherWarehouse {
    id: string;
    name: string;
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
    otherWarehouses: OtherWarehouse[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

type FilterType = "ALL" | "CRITICAL" | "OUT_OF_STOCK" | "NEGATIVE";
type SortKey = "name" | "quantity" | "netPurchasePrice" | "totalValue";
type SortDirection = "asc" | "desc";

const CRITICAL_LEVEL = 10;

const FILTER_CONFIG: {
    key: FilterType;
    label: string;
    icon: React.ReactNode;
    color: string;
    activeColor: string;
}[] = [
    {
        key: "ALL",
        label: "Tümü",
        icon: <LayoutList className="h-3.5 w-3.5" />,
        color: "bg-background text-muted-foreground border-border",
        activeColor: "bg-primary text-primary-foreground border-primary shadow-sm",
    },
    {
        key: "CRITICAL",
        label: "Kritik Stok",
        icon: <AlertTriangle className="h-3.5 w-3.5" />,
        color: "bg-background text-red-600 border-border",
        activeColor: "bg-red-500 text-white border-red-500 shadow-sm",
    },
    {
        key: "OUT_OF_STOCK",
        label: "Tükenenler",
        icon: <XCircle className="h-3.5 w-3.5" />,
        color: "bg-background text-zinc-500 border-border",
        activeColor: "bg-zinc-600 text-white border-zinc-600 shadow-sm",
    },
    {
        key: "NEGATIVE",
        label: "Eksi Stok",
        icon: <TrendingDown className="h-3.5 w-3.5" />,
        color: "bg-background text-orange-500 border-border",
        activeColor: "bg-orange-500 text-white border-orange-500 shadow-sm",
    },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(value: number) {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
}

function netPrice(purchasePrice: number, taxRate: number) {
    return purchasePrice * (1 + taxRate / 100);
}

function getStockStatus(qty: number): { label: string; className: string } {
    if (qty < 0)  return { label: "Eksi",    className: "bg-orange-50 text-orange-700 border-orange-300" };
    if (qty === 0) return { label: "Tükendi", className: "bg-zinc-100 text-zinc-600 border-zinc-300" };
    if (qty <= CRITICAL_LEVEL) return { label: "Kritik", className: "bg-red-50 text-red-700 border-red-200" };
    return { label: "Normal", className: "bg-green-50 text-green-700 border-green-200" };
}

// ─── Sortable Header ──────────────────────────────────────────────────────────

function SortableHeader({
    label,
    sortKey,
    sortConfig,
    onSort,
    className,
    align = "left",
}: {
    label: string;
    sortKey: SortKey;
    sortConfig: { key: SortKey; direction: SortDirection };
    onSort: (key: SortKey) => void;
    className?: string;
    align?: "left" | "right" | "center";
}) {
    const isActive = sortConfig.key === sortKey;
    const Icon = isActive
        ? sortConfig.direction === "asc"
            ? ChevronUp
            : ChevronDown
        : ChevronsUpDown;

    const containerClasses = align === "right"
        ? "flex items-center justify-end gap-1.5"
        : align === "center"
            ? "flex items-center justify-center gap-1.5"
            : "flex items-center justify-start gap-1.5";

    const safeClassName = className ? className.replace(/text-zinc-\d+/g, "") : "";

    return (
        <TableHead
            className={`cursor-pointer select-none group transition-colors duration-200 ${
                isActive ? "text-orange-500" : "text-muted-foreground hover:text-foreground"
            } ${safeClassName}`}
            onClick={() => onSort(sortKey)}
        >
            <div className={containerClasses}>
                {label}
                <Icon
                    className={`h-3.5 w-3.5 transition-opacity ${
                        isActive ? "opacity-100" : "opacity-30 group-hover:opacity-60"
                    }`}
                />
            </div>
        </TableHead>
    );
}

// ─── Main Client Component ────────────────────────────────────────────────────

export function WarehouseDetailClient({ warehouse, totalWarehouses, otherWarehouses }: WarehouseDetailClientProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    // Filter / sort state
    const [searchTerm, setSearchTerm] = useState("");
    const [activeFilter, setActiveFilter] = useState<FilterType>("ALL");
    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({
        key: "name",
        direction: "asc",
    });

    // ── Modal state ──
    const [adjustTarget, setAdjustTarget] = useState<WarehouseStock | null>(null);
    const [adjustQty, setAdjustQty] = useState<string>("");
    const [adjustReason, setAdjustReason] = useState("");
    const [isAdjusting, setIsAdjusting] = useState(false);

    const [transferTarget, setTransferTarget] = useState<WarehouseStock | null>(null);
    const [transferQty, setTransferQty] = useState<string>("");
    const [transferDest, setTransferDest] = useState("");
    const [transferNotes, setTransferNotes] = useState("");
    const [isTransferring, setIsTransferring] = useState(false);

    const handleSort = (key: SortKey) => {
        setSortConfig((prev) =>
            prev.key === key
                ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
                : { key, direction: key === "name" ? "asc" : "desc" }
        );
    };

    // ── Quick-count badges per filter ──
    const counts = useMemo(() => ({
        ALL:         warehouse.stocks.length,
        CRITICAL:    warehouse.stocks.filter(s => s.quantity > 0 && s.quantity <= CRITICAL_LEVEL).length,
        OUT_OF_STOCK:warehouse.stocks.filter(s => s.quantity === 0).length,
        NEGATIVE:    warehouse.stocks.filter(s => s.quantity < 0).length,
    }), [warehouse.stocks]);

    // ── Filtered + sorted stocks ──
    const processedStocks = useMemo(() => {
        let result = [...warehouse.stocks];

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            result = result.filter(
                s => s.productName.toLowerCase().includes(term) || s.sku.toLowerCase().includes(term)
            );
        }

        if (activeFilter === "CRITICAL")     result = result.filter(s => s.quantity > 0 && s.quantity <= CRITICAL_LEVEL);
        if (activeFilter === "OUT_OF_STOCK") result = result.filter(s => s.quantity === 0);
        if (activeFilter === "NEGATIVE")     result = result.filter(s => s.quantity < 0);

        result.sort((a, b) => {
            const dir = sortConfig.direction === "asc" ? 1 : -1;
            if (sortConfig.key === "name")
                return a.productName.localeCompare(b.productName, "tr") * dir;
            if (sortConfig.key === "quantity")
                return (a.quantity - b.quantity) * dir;
            if (sortConfig.key === "netPurchasePrice") {
                const aNet = netPrice(a.purchasePrice, a.taxRate);
                const bNet = netPrice(b.purchasePrice, b.taxRate);
                return (aNet - bNet) * dir;
            }
            if (sortConfig.key === "totalValue") {
                const aTotal = netPrice(a.purchasePrice, a.taxRate) * a.quantity;
                const bTotal = netPrice(b.purchasePrice, b.taxRate) * b.quantity;
                return (aTotal - bTotal) * dir;
            }
            return 0;
        });

        return result;
    }, [warehouse.stocks, searchTerm, activeFilter, sortConfig]);

    // ── Handlers ──

    const openAdjustModal = (stock: WarehouseStock) => {
        setAdjustTarget(stock);
        setAdjustQty(String(stock.quantity));
        setAdjustReason("");
    };

    const openTransferModal = (stock: WarehouseStock) => {
        setTransferTarget(stock);
        setTransferQty("1");
        setTransferDest(otherWarehouses[0]?.id || "");
        setTransferNotes("");
    };

    const handleAdjust = async () => {
        if (!adjustTarget) return;
        const qty = parseFloat(adjustQty);
        if (isNaN(qty) || qty < 0) {
            toast.error("Geçerli bir miktar girin.");
            return;
        }

        setIsAdjusting(true);
        startTransition(async () => {
            const result = await adjustStock(warehouse.id, adjustTarget.id, qty, adjustReason);
            if ("error" in result) {
                toast.error(result.error);
            } else {
                toast.success(`${adjustTarget.productName} stoğu güncellendi.`);
                setAdjustTarget(null);
                router.refresh();
            }
            setIsAdjusting(false);
        });
    };

    const handleTransfer = async () => {
        if (!transferTarget || !transferDest) {
            toast.error("Hedef depo seçin.");
            return;
        }
        const qty = parseFloat(transferQty);
        if (isNaN(qty) || qty <= 0) {
            toast.error("Geçerli bir miktar girin.");
            return;
        }

        setIsTransferring(true);
        startTransition(async () => {
            const result = await transferStock(warehouse.id, transferDest, transferTarget.productId, qty, transferNotes);
            if ("error" in result) {
                toast.error(result.error);
            } else {
                toast.success(`${qty} adet ${transferTarget.productName} transfer edildi.`);
                setTransferTarget(null);
                router.refresh();
            }
            setIsTransferring(false);
        });
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* ── Header ── */}
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h1 className="text-3xl font-bold tracking-tight">{warehouse.name}</h1>
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            Aktif
                        </Badge>
                    </div>
                    <EditWarehouseDialog warehouse={warehouse} totalWarehouses={totalWarehouses} />
                </div>
                {warehouse.address && (
                    <div className="flex items-center text-sm text-muted-foreground">
                        <MapPin className="mr-1.5 h-4 w-4" />
                        {warehouse.address}
                    </div>
                )}
            </div>

            {/* ── KPI Cards ── */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-border/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Ürün Çeşidi</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{warehouse.totalProducts}</div>
                        <p className="text-xs text-muted-foreground mt-0.5">Farklı SKU sayısı</p>
                    </CardContent>
                </Card>
                <Card className="border-border/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Toplam Stok</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{warehouse.totalQuantity}</div>
                        <p className="text-xs text-muted-foreground mt-0.5">Tüm ürünlerin toplamı</p>
                    </CardContent>
                </Card>
                <Card className="border-border/50 shadow-sm shadow-primary/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Bağlı Sermaye</CardTitle>
                        <Coins className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-primary">{formatCurrency(warehouse.totalValue)}</div>
                        <p className="text-xs text-muted-foreground mt-0.5">Alış fiyatı üzerinden</p>
                    </CardContent>
                </Card>
            </div>

            {/* ── Inventory Operation Desk ── */}
            <div className="rounded-xl border border-border/50 bg-card overflow-hidden shadow-sm">

                {/* Toolbar */}
                <div className="p-4 border-b border-border/40 bg-muted/20 flex flex-col sm:flex-row gap-3 items-center justify-between">
                    {/* Pill Filters */}
                    <div className="flex flex-wrap gap-2 order-2 sm:order-1 w-full sm:w-auto">
                        {FILTER_CONFIG.map((f) => {
                            const isActive = activeFilter === f.key;
                            return (
                                <Button
                                    key={f.key}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setActiveFilter(f.key)}
                                    className={`h-8 px-3 text-xs gap-1.5 transition-all outline-none border ${
                                        isActive ? f.activeColor : `hover:bg-muted ${f.color}`
                                    }`}
                                >
                                    {f.icon}
                                    {f.label}
                                    <span className={`ml-0.5 rounded-full px-1.5 py-0 text-[10px] font-bold ${
                                        isActive ? "bg-white/30 text-inherit" : "bg-muted-foreground/15 text-muted-foreground"
                                    }`}>
                                        {counts[f.key]}
                                    </span>
                                </Button>
                            );
                        })}
                    </div>

                    {/* Search */}
                    <div className="relative w-full sm:w-[260px] order-1 sm:order-2 shrink-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Ürün adı veya SKU ara..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 h-9 bg-background focus-visible:ring-1"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <Table className="table-fixed w-full min-w-[860px]">
                        <TableHeader className="bg-muted/30">
                            <TableRow>
                                <SortableHeader
                                    label="Ürün Adı / SKU"
                                    sortKey="name"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    className="w-[36%]"
                                />
                                <SortableHeader
                                    label="Miktar"
                                    sortKey="quantity"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="right"
                                    className="text-right w-[13%]"
                                />
                                <TableHead className="text-center font-semibold w-[13%]">Durum</TableHead>
                                <SortableHeader
                                    label="Alış Fiyatı (Vergiler dahil)"
                                    sortKey="netPurchasePrice"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="right"
                                    className="text-right w-[17%]"
                                />
                                <SortableHeader
                                    label="Toplam Değer"
                                    sortKey="totalValue"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="right"
                                    className="text-right w-[15%]"
                                />
                                {/* Actions column */}
                                <TableHead className="w-[6%]" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {processedStocks.length > 0 ? (
                                processedStocks.map((stock) => {
                                    const status = getStockStatus(stock.quantity);
                                    const net = netPrice(stock.purchasePrice, stock.taxRate);
                                    const totalNet = net * stock.quantity;
                                    return (
                                        <TableRow key={stock.id} className="hover:bg-muted/20 transition-colors group">
                                            <TableCell className="font-medium w-[36%]">
                                                <div className="truncate" title={stock.productName}>{stock.productName}</div>
                                                <div className="text-xs text-muted-foreground font-normal truncate" title={stock.sku}>{stock.sku}</div>
                                            </TableCell>
                                            <TableCell className={`text-right font-bold tabular-nums w-[13%] ${
                                                stock.quantity < 0  ? "text-orange-600" :
                                                stock.quantity === 0 ? "text-zinc-400" :
                                                stock.quantity <= CRITICAL_LEVEL ? "text-red-600" : ""
                                            }`}>
                                                {stock.quantity}
                                                <span className="text-xs font-normal text-muted-foreground ml-1">
                                                    {stock.unit}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-center w-[13%]">
                                                <Badge variant="outline" className={`text-[11px] px-2 whitespace-nowrap ${status.className}`}>
                                                    {status.label}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-medium tabular-nums text-muted-foreground w-[17%] truncate" title={formatCurrency(net)}>
                                                {formatCurrency(net)}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold tabular-nums w-[15%] truncate" title={formatCurrency(totalNet)}>
                                                {formatCurrency(totalNet)}
                                            </TableCell>

                                            {/* ── Row Actions ── */}
                                            <TableCell className="w-[6%] text-right pr-3">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7 transition-opacity"
                                                        >
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-44">
                                                        <DropdownMenuItem
                                                            className="gap-2 cursor-pointer"
                                                            onClick={() => openAdjustModal(stock)}
                                                        >
                                                            <ClipboardList className="h-4 w-4 text-muted-foreground" />
                                                            Hızlı Sayım
                                                        </DropdownMenuItem>
                                                        {otherWarehouses.length > 0 && (
                                                            <>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    className="gap-2 cursor-pointer"
                                                                    onClick={() => openTransferModal(stock)}
                                                                >
                                                                    <ArrowLeftRight className="h-4 w-4 text-muted-foreground" />
                                                                    Depoya Transfer
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-40 text-center">
                                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                            <Package className="h-8 w-8 opacity-30" />
                                            <p className="text-sm">
                                                {searchTerm || activeFilter !== "ALL"
                                                    ? "Bu kriterlere uygun ürün bulunamadı."
                                                    : "Depoda henüz ürün bulunmuyor."}
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Footer */}
                {processedStocks.length > 0 && (
                    <div className="px-4 py-2.5 border-t border-border/30 bg-muted/10 text-xs text-muted-foreground">
                        {processedStocks.length} ürün gösteriliyor
                        {processedStocks.length !== warehouse.stocks.length && (
                            <span className="ml-1">(toplam {warehouse.stocks.length} kayıttan)</span>
                        )}
                    </div>
                )}
            </div>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* ── MODAL 1: Hızlı Sayım ── */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <Dialog open={!!adjustTarget} onOpenChange={(open) => !open && setAdjustTarget(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ClipboardList className="h-5 w-5 text-primary" />
                            Hızlı Sayım
                        </DialogTitle>
                        <DialogDescription>
                            <span className="font-medium text-foreground">{adjustTarget?.productName}</span> için
                            gerçek raf stoğunu girin. Sistem farkı otomatik kaydeder.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="flex gap-4 rounded-lg bg-muted/40 p-3 text-sm">
                            <div>
                                <span className="text-muted-foreground">Sistemdeki Miktar:</span>{" "}
                                <span className="font-semibold">{adjustTarget?.quantity} {adjustTarget?.unit}</span>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adj-qty">Gerçek Raf Stoğu</Label>
                            <Input
                                id="adj-qty"
                                type="number"
                                min="0"
                                step="0.01"
                                value={adjustQty}
                                onChange={(e) => setAdjustQty(e.target.value)}
                                className="h-11 text-lg font-semibold"
                                autoFocus
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adj-reason">Açıklama (opsiyonel)</Label>
                            <Input
                                id="adj-reason"
                                placeholder="Örn: Yıllık sayım, hasar vb."
                                value={adjustReason}
                                onChange={(e) => setAdjustReason(e.target.value)}
                            />
                        </div>

                        {adjustQty !== "" && !isNaN(parseFloat(adjustQty)) && parseFloat(adjustQty) !== adjustTarget?.quantity && (
                            <div className={`text-sm rounded-md px-3 py-2 font-medium ${
                                parseFloat(adjustQty) > (adjustTarget?.quantity ?? 0)
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-700"
                            }`}>
                                {parseFloat(adjustQty) > (adjustTarget?.quantity ?? 0) ? "+" : ""}
                                {(parseFloat(adjustQty) - (adjustTarget?.quantity ?? 0)).toFixed(2)} {adjustTarget?.unit} fark oluşacak
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAdjustTarget(null)}>İptal</Button>
                        <Button onClick={handleAdjust} disabled={isAdjusting || isPending}>
                            {(isAdjusting || isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            Kaydet
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* ── MODAL 2: Transfer ── */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <Dialog open={!!transferTarget} onOpenChange={(open) => !open && setTransferTarget(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ArrowLeftRight className="h-5 w-5 text-primary" />
                            Depoya Transfer
                        </DialogTitle>
                        <DialogDescription>
                            <span className="font-medium text-foreground">{transferTarget?.productName}</span> ürününü
                            başka bir depoya transfer edin.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="flex gap-4 rounded-lg bg-muted/40 p-3 text-sm">
                            <div>
                                <span className="text-muted-foreground">Mevcut Stok:</span>{" "}
                                <span className="font-semibold">{transferTarget?.quantity} {transferTarget?.unit}</span>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Hedef Depo</Label>
                            <Select value={transferDest} onValueChange={setTransferDest}>
                                <SelectTrigger className="h-10">
                                    <SelectValue placeholder="Depo seçin..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {otherWarehouses.map((w) => (
                                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="tr-qty">Transfer Miktarı</Label>
                            <Input
                                id="tr-qty"
                                type="number"
                                min="1"
                                max={transferTarget?.quantity}
                                step="0.01"
                                value={transferQty}
                                onChange={(e) => setTransferQty(e.target.value)}
                                className="h-11 text-lg font-semibold"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="tr-notes">Not (opsiyonel)</Label>
                            <Input
                                id="tr-notes"
                                placeholder="Transfer nedeni..."
                                value={transferNotes}
                                onChange={(e) => setTransferNotes(e.target.value)}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setTransferTarget(null)}>İptal</Button>
                        <Button onClick={handleTransfer} disabled={isTransferring || isPending}>
                            {(isTransferring || isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            Transfer Et
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
    FileText, Eye, MoreHorizontal, RefreshCw, Pencil, Trash2,
    CheckCircle2, Check, FileSignature, ChevronUp, ChevronDown,
    ChevronsUpDown, Banknote, XCircle, TimerOff, Send, Tag, User,
    CalendarClock, X, Printer, Archive
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
    convertOfferToInvoice,
    updateOfferStatus,
    updateOfferStatusBulk,
    bulkUpdateOffers,
    deleteOffersBulk,
} from "@/lib/actions/offers";
import { toast } from "sonner";
import { OfferStatusTabs } from "./offer-status-tabs";
import { OfferSearchBar } from "./offer-search-bar";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { DynamicIcon } from "@/components/ui/dynamic-icon";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { getOfferBulkMenuData, type BulkMenuCategory } from "@/lib/actions/bulk-menu";
import { CreatableCombobox } from "@/components/ui/creatable-combobox";
import { CategoryQuickCreateDialog } from "@/components/categories/category-quick-create-dialog";

interface Offer {
    id: string;
    offerNumber: string;
    date: Date;
    validUntil: Date;
    grandTotal: any;
    status: string;
    contact: {
        name: string;
    };
    title?: string | null;
}

interface OffersTableProps {
    offers: Offer[];
}

const statusIconColors: Record<string, { bg: string, text: string, hover: string, active: string }> = {
    DRAFT: { bg: "bg-gray-50", text: "text-gray-600", hover: "hover:bg-gray-100", active: "bg-gray-600" },
    SENT: { bg: "bg-orange-50", text: "text-orange-600", hover: "hover:bg-orange-100", active: "bg-orange-600" },
    ACCEPTED: { bg: "bg-blue-50", text: "text-blue-600", hover: "hover:bg-blue-100", active: "bg-blue-600" },
    REJECTED: { bg: "bg-red-50", text: "text-red-600", hover: "hover:bg-red-100", active: "bg-red-600" },
    CONVERTED: { bg: "bg-emerald-50", text: "text-emerald-600", hover: "hover:bg-emerald-100", active: "bg-emerald-600" },
    EXPIRED: { bg: "bg-red-50", text: "text-red-600", hover: "hover:bg-red-100", active: "bg-red-600" },
    CANCELLED: { bg: "bg-red-50", text: "text-red-600", hover: "hover:bg-red-100", active: "bg-red-600" },
};

// Duruma göre satır ikonu
const getRowIcon = (status: string) => {
    switch (status) {
        case "CONVERTED": return Banknote;
        case "ACCEPTED":  return CheckCircle2;
        case "REJECTED":  return XCircle;
        case "CANCELLED": return XCircle;
        case "EXPIRED":   return TimerOff;
        case "SENT":      return Send;
        default:          return FileText; // DRAFT ve bilinmeyenler
    }
};

// ─── Sortable Header ──────────────────────────────────────────────────────────

function SortableHeader({
    label,
    sortKey,
    sortConfig,
    onSort,
    className,
    align = "left",
}: {
    label: string | React.ReactNode;
    sortKey: string;
    sortConfig: { key: string; direction: "asc" | "desc" };
    onSort: (key: string) => void;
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
                isActive ? "text-blue-600" : "text-muted-foreground hover:text-foreground"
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

export function OffersTable({ offers }: OffersTableProps) {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);

    // Hızlı Kategori & Personel Modalı State (Bulk Menu İçin)
    const [quickCategoryOpen, setQuickCategoryOpen] = useState(false);
    const [quickCategoryInitialName, setQuickCategoryInitialName] = useState("");
    const [quickPersonnelOpen, setQuickPersonnelOpen] = useState(false);
    const [quickPersonnelInitialName, setQuickPersonnelInitialName] = useState("");

    // ─── Lazy-loaded bulk menu data ───────────────────────────────────────────
    // Fetched only once, on the first time the user selects any row.
    const [bulkMenuData, setBulkMenuData] = useState<{
        salesCategories: BulkMenuCategory[];
        personnel: BulkMenuCategory[];
    }>({ salesCategories: [], personnel: [] });
    const hasFetchedBulkData = useRef(false);

    useEffect(() => {
        if (selectedIds.length > 0 && !hasFetchedBulkData.current) {
            hasFetchedBulkData.current = true;
            getOfferBulkMenuData().then(setBulkMenuData);
        }
    }, [selectedIds.length]);
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
        key: "date",
        direction: "desc"
    });

    const handleSort = (key: string) => {
        setSortConfig(current => ({
            key,
            direction: current.key === key && current.direction === "asc" ? "desc" : "asc"
        }));
    };

    // Filter and Sort Data
    const sortedOffers = useMemo(() => {
        const sortableOffers = [...offers];
        
        sortableOffers.sort((a, b) => {
            const direction = sortConfig.direction === "asc" ? 1 : -1;
            
            switch (sortConfig.key) {
                case "offerNumber":
                    return direction * (a.offerNumber || "").localeCompare(b.offerNumber || "");
                case "customer":
                    return direction * (a.contact?.name || "").localeCompare(b.contact?.name || "");
                case "date":
                    return direction * (new Date(a.date).getTime() - new Date(b.date).getTime());
                case "validUntil": {
                    const aDate = a.validUntil ? new Date(a.validUntil).getTime() : 0;
                    const bDate = b.validUntil ? new Date(b.validUntil).getTime() : 0;
                    return direction * (aDate - bDate);
                }
                case "grandTotal":
                    return direction * ((Number(a.grandTotal) || 0) - (Number(b.grandTotal) || 0));
                case "status":
                    return direction * (a.status || "").localeCompare(b.status || "");
                default:
                    return 0;
            }
        });
        
        return sortableOffers;
    }, [offers, sortConfig]);

    // Eylem seviyesi kilit: Bu tekliflerin DURUMU değiştirilemez.
    // Seçim ise tamamen serbest — tüm satırlar seçilebilir.
    const isStatusLocked = (offer: Offer): boolean => {
        if (offer.status === "CONVERTED" || offer.status === "CANCELLED" || offer.status === "REJECTED") {
            return true;
        }
        if (
            offer.validUntil &&
            new Date(offer.validUntil) < new Date() &&
            offer.status !== "ACCEPTED" &&
            offer.status !== "CONVERTED"
        ) {
            return true;
        }
        return false;
    };

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            // Tüm teklifler seçilebilir — kilit yok
            setSelectedIds(offers.map((o) => o.id));
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelect = (id: string) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const formatCurrency = (value: any, currency?: string | null) => {
        // Sanitize: must be a non-empty 3-char string, otherwise fall back to TRY
        const safeCurrency =
            currency && currency.trim().length === 3
                ? currency.trim().toUpperCase()
                : "TRY";

        const formatted = new Intl.NumberFormat("tr-TR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(Number(value) || 0);

        const symbol = safeCurrency === "TRY" ? "₺" : safeCurrency;
        return `${formatted} ${symbol}`;
    };

    const getStatusBadge = (status: string) => {
        const baseClass = "h-6 px-2 py-0 text-[11px] font-medium border shadow-none shrink-0 inline-flex items-center justify-center min-w-[70px]";
        switch (status) {
            case "DRAFT":
                return <Badge className={cn(baseClass, "bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-50")}>Taslak</Badge>;
            case "SENT":
                return <Badge className={cn(baseClass, "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50")}>Cevap Bekleyen</Badge>;
            case "ACCEPTED":
                return <Badge className={cn(baseClass, "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50")}>Onaylanan</Badge>;
            case "REJECTED":
                return <Badge className={cn(baseClass, "bg-red-50 text-red-700 border-red-200 hover:bg-red-50")}>Reddedilen</Badge>;
            case "CONVERTED":
                return <Badge className={cn(baseClass, "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50")}>Faturalanan</Badge>;
            case "EXPIRED":
                return <Badge className={cn(baseClass, "bg-red-50 text-red-700 border-red-200 hover:bg-red-50")}>Süresi Geçmiş</Badge>;
            case "CANCELLED":
                return <Badge className={cn(baseClass, "bg-red-50 text-red-700 border-red-200 hover:bg-red-50")}>İptal Edildi</Badge>;
            default:
                return <Badge className={baseClass}>{status}</Badge>;
        }
    };

    const handleStatusChange = async (offerId: string, newStatus: string) => {
        setLoading(offerId);
        const result = await updateOfferStatus(offerId, newStatus);
        setLoading(null);

        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success("Teklif durumu güncellendi");
            router.refresh();
        }
    };

    // Tüm teklifler seçilebilir — "Tümünü Seç" tüm satırları kapsar.
    const isAllSelected = offers.length > 0 && selectedIds.length === offers.length;
    const isSomeSelected = selectedIds.length > 0 && selectedIds.length < offers.length;

    // Seçilenler içinde kaç tanesi durum değiştirilemez?
    const lockedSelectedCount = selectedIds.filter((id) => {
        const offer = offers.find((o) => o.id === id);
        return offer ? isStatusLocked(offer) : false;
    }).length;

    const handleBulkStatusUpdate = async (newStatus: string) => {
        // Eylem anında kilit: durumu değiştirilemeyen teklifleri sessizce dışla
        const eligibleIds = selectedIds.filter((id) => {
            const offer = offers.find((o) => o.id === id);
            return offer ? !isStatusLocked(offer) : false;
        });

        if (eligibleIds.length === 0) {
            toast.warning("Seçilen tekliflerin tamamı faturalanmış, iptal edilmiş veya reddedilmiş olduğu için durum güncellenemez.");
            return;
        }

        setLoading("bulk");
        const result = await updateOfferStatusBulk(eligibleIds, newStatus);
        setLoading(null);

        if (result.error) {
            toast.error(result.error);
        } else {
            const skipped = selectedIds.length - eligibleIds.length;
            if (skipped > 0) {
                toast.success(`${eligibleIds.length} teklifin durumu güncellendi. ${skipped} teklif (faturalanmış/iptal/reddedilmiş) hariç tutuldu.`);
            } else {
                toast.success("Seçili tekliflerin durumu güncellendi");
            }
            setSelectedIds([]);
            router.refresh();
        }
    };

    const handleBulkFieldUpdate = async (
        field: "salesCategoryId" | "personnelId" | "validUntil",
        value: string | null | Date,
    ) => {
        setLoading("bulk-field");
        const data: any = {};
        data[field] = value;
        const result = await bulkUpdateOffers(selectedIds, data);
        setLoading(null);

        if (!result.success) {
            toast.error(result.error);
        } else {
            const label =
                field === "salesCategoryId" ? "kategorisi" :
                field === "personnelId" ? "sorumlusu" : "geçerlilik tarihi";
            toast.success(`${result.count} teklifin ${label} güncellendi.`);
            router.refresh();
        }
    };

    const handleBulkDelete = async () => {
        setLoading("bulk-delete");
        const result = await deleteOffersBulk(selectedIds);
        setLoading(null);
        setShowDeleteDialog(false);

        if (!result.success) {
            toast.error(result.error);
        } else {
            const skipped = selectedIds.length - (result.count ?? 0);
            if (skipped > 0) {
                toast.success(`${result.count} teklif silindi. ${skipped} teklif (faturalanmış) hariç tutuldu.`);
            } else {
                toast.success(`${result.count} teklif başarıyla silindi.`);
            }
            setSelectedIds([]);
            router.refresh();
        }
    };

    // ─── Bulk Action Bar Component ─────────────────────────────────────────────
    const BulkActionBar = () => (
        <div className="flex items-center gap-1.5 py-1 px-1.5 bg-background/80 backdrop-blur-md border border-border/60 rounded-xl shadow-sm shadow-black/5 overflow-x-auto no-scrollbar">
            {/* Selected count pill */}
            <div className="px-3 h-9 flex items-center bg-zinc-100/80 border border-zinc-200/60 rounded-lg text-sm font-medium text-zinc-700 shrink-0 gap-1.5">
                <span className="text-zinc-900 font-semibold">{selectedIds.length}</span>
                <span className="text-zinc-500 font-normal">seçili</span>
            </div>

            <div className="w-px h-8 bg-border mx-1 shrink-0" />

            {/* Durum Değiştir */}
            <Select onValueChange={handleBulkStatusUpdate}>
                <SelectTrigger className="h-9 w-auto min-w-[135px] border-dashed border-border bg-transparent text-zinc-600 hover:bg-zinc-100/80 text-xs gap-1.5 shadow-none">
                    <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground" />
                        <SelectValue placeholder="Durum Değiştir" />
                    </div>
                </SelectTrigger>
                <SelectContent>
                    {lockedSelectedCount > 0 && (
                        <div className="px-2 py-1.5 text-[10px] text-amber-600 bg-amber-50 border-b border-amber-100 rounded-t-sm">
                            {lockedSelectedCount} teklif durum değiştirilemez — atlanacak
                        </div>
                    )}
                    <SelectItem value="DRAFT">Taslak Yap</SelectItem>
                    <SelectItem value="SENT">Cevap Bekleyen</SelectItem>
                    <SelectItem value="ACCEPTED">Onaylanan</SelectItem>
                    <SelectItem value="REJECTED">Reddedilen</SelectItem>
                    <SelectItem value="CONVERTED">Faturalanan</SelectItem>
                </SelectContent>
            </Select>

            {/* Kategori Ata (Glassmorphic Inline Creation) */}
            <div className="relative">
                <CreatableCombobox
                    options={[
                        { label: "— Kategoriyi Temizle", value: "CLEAR", color: null, icon: null },
                        ...bulkMenuData.salesCategories.map((c: any) => ({
                            label: c.name,
                            value: c.id,
                            color: c.color,
                            icon: c.icon
                        }))
                    ]}
                    value={undefined}
                    onChange={(val) => {
                        if (!val) return;
                        if (val === "CLEAR") {
                            handleBulkFieldUpdate("salesCategoryId", null);
                        } else {
                            handleBulkFieldUpdate("salesCategoryId", val);
                        }
                    }}
                    onInterceptCreate={(name) => {
                        setQuickCategoryInitialName(name);
                        setQuickCategoryOpen(true);
                    }}
                    searchPlaceholder="Kategori ara veya yarat..."
                    createLabel="kategorisi oluştur"
                    customTrigger={
                        <Button variant="ghost" size="sm" className="h-9 px-3 text-zinc-600 gap-2 font-medium hover:bg-zinc-100/80 hover:text-zinc-900">
                            <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                            Kategori
                        </Button>
                    }
                    customRender={(opt) => {
                        if (opt.value === "CLEAR") {
                            return <div className="flex items-center gap-2 text-muted-foreground">— Kategoriyi Temizle</div>;
                        }
                        return (
                            <div
                                className="flex items-center gap-2 px-2 py-1 rounded-md w-full"
                                style={{
                                    backgroundColor: `${opt.color || '#e2e8f0'}15`,
                                    color: opt.color || '#475569',
                                    borderColor: `${opt.color || '#e2e8f0'}30`,
                                    borderWidth: '1px'
                                }}
                            >
                                {opt.icon && <DynamicIcon name={opt.icon} className="size-3.5 shrink-0" />}
                                <span className="text-xs font-medium">{opt.label}</span>
                            </div>
                        );
                    }}
                />
            </div>

            {/* Sorumlu Ata (Glassmorphic Inline Creation) */}
            <div className="relative">
                <CreatableCombobox
                    options={[
                        { label: "— Sorumluyu Temizle", value: "CLEAR", color: null, icon: null },
                        ...bulkMenuData.personnel.map((p: any) => ({
                            label: p.name,
                            value: p.id,
                            color: p.color,
                            icon: p.icon
                        }))
                    ]}
                    value={undefined}
                    onChange={(val) => {
                        if (!val) return;
                        if (val === "CLEAR") {
                            handleBulkFieldUpdate("personnelId", null);
                        } else {
                            handleBulkFieldUpdate("personnelId", val);
                        }
                    }}
                    onInterceptCreate={(name) => {
                        setQuickPersonnelInitialName(name);
                        setQuickPersonnelOpen(true);
                    }}
                    searchPlaceholder="Sorumlu ara veya yarat..."
                    createLabel="adında personel ekle"
                    customTrigger={
                        <Button variant="ghost" size="sm" className="h-9 px-3 text-zinc-600 gap-2 font-medium hover:bg-zinc-100/80 hover:text-zinc-900">
                            <User className="w-3.5 h-3.5 text-muted-foreground" />
                            Sorumlu
                        </Button>
                    }
                    customRender={(opt) => {
                        if (opt.value === "CLEAR") {
                            return <div className="flex items-center gap-2 text-muted-foreground">— Sorumluyu Temizle</div>;
                        }
                        return (
                            <div
                                className="flex items-center gap-2 px-2 py-1 rounded-md w-full"
                                style={{
                                    backgroundColor: `${opt.color || '#64748b'}15`,
                                    color: opt.color || '#475569',
                                    borderColor: `${opt.color || '#64748b'}30`,
                                    borderWidth: '1px'
                                }}
                            >
                                {opt.icon && <DynamicIcon name={opt.icon} className="size-3.5 shrink-0" />}
                                <span className="text-xs font-medium">{opt.label}</span>
                            </div>
                        );
                    }}
                />
            </div>

            {/* Geçerlilik Tarihi */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-9 px-3 text-zinc-600 gap-2 font-medium hover:bg-zinc-100/80 hover:text-zinc-900">
                        <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        Geçerlilik Tarihi
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[220px]">
                    <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">Geçerlilik Süresi</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {[7, 14, 30, 45, 60, 90].map((days) => {
                        const d = new Date();
                        d.setDate(d.getDate() + days);
                        return (
                            <DropdownMenuItem
                                key={days}
                                onClick={() => handleBulkFieldUpdate("validUntil", d)}
                                className="cursor-pointer text-xs"
                            >
                                +{days} Gün ({format(d, "d MMM yyyy", { locale: tr })})
                            </DropdownMenuItem>
                        );
                    })}
                    <DropdownMenuSeparator />
                    <div className="p-1">
                        <DatePickerWheel
                            value={undefined}
                            onChange={(date) => {
                                if (date) handleBulkFieldUpdate("validUntil", date);
                            }}
                            placeholder="Özel Tarih Belirle"
                            className="w-full h-8 px-2 text-xs font-normal border-none shadow-none justify-start hover:bg-accent rounded-md"
                        />
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Yazdır */}
            <Button
                variant="ghost"
                size="sm"
                className="h-9 px-3 text-zinc-600 gap-1.5 font-medium hover:bg-zinc-100/80 hover:text-zinc-900 shrink-0"
                onClick={() => toast.info("Yazdırma modülü başlatılıyor...")}
            >
                <Printer className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                Yazdır
            </Button>

            {/* Diğer Operasyonlar (Arşivle, Sil) */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-9 px-3 gap-1.5 text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-900 font-medium shrink-0">
                        <MoreHorizontal className="w-4 h-4 text-muted-foreground shrink-0" />
                        Diğer
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[180px]">
                    <DropdownMenuItem
                        className="cursor-pointer gap-2 py-2"
                        onClick={() => toast.info("Arşivleme modülü başlatılıyor...")}
                    >
                        <Archive className="w-4 h-4 text-muted-foreground" />
                        Teklifi Arşivle
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className="cursor-pointer gap-2 py-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                        onClick={() => setShowDeleteDialog(true)}
                        disabled={loading === "bulk-delete"}
                    >
                        <Trash2 className="w-4 h-4" />
                        Teklifi Sil
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Spacer */}
            <div className="flex-1 min-w-[10px]" />

            {/* Status warning (Glassmorphic Red Pill) */}
            {lockedSelectedCount > 0 && (
                <div className="flex items-center px-2.5 h-7 rounded-full bg-red-500/10 border border-red-500/20 backdrop-blur-md shrink-0 mr-1">
                    <span className="text-[11px] font-medium text-red-600/90">
                        {lockedSelectedCount} teklifin durumu değiştirilmeyecek
                    </span>
                </div>
            )}

            <div className="w-px h-8 bg-border mx-0.5 shrink-0" />

            {/* Seçimi Kapat */}
            <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-zinc-100/80 shrink-0"
                onClick={() => setSelectedIds([])}
            >
                <X className="w-4 h-4" />
            </Button>
        </div>
    );

    return (
        <>
            {/* Bulk Delete Confirmation Dialog */}
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Teklifleri Sil</AlertDialogTitle>
                        <AlertDialogDescription>
                            Seçili <strong>{selectedIds.length}</strong> teklifi silmek istediğinizden emin misiniz?
                            Bu işlem geri alınamaz. Faturalanmış teklifler (varsa) korunacak ve hariç tutulacaktır.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Vazgeç</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={handleBulkDelete}
                        >
                            Evet, Sil
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <div className="space-y-3">
                {/* Unified Toolbar — fixed height to prevent layout shift */}
                <div className="flex items-center justify-between gap-4 h-14 min-h-[56px]">
                    {/* LEFT: Context Switcher (Filters OR Bulk Actions) */}
                    <div className="flex-1 min-w-0 flex items-center">
                        <AnimatePresence mode="wait" initial={false}>
                            {selectedIds.length > 0 ? (
                                <motion.div
                                    key="bulk-bar"
                                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="w-full sticky top-4 z-50"
                                >
                                    <BulkActionBar />
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="status-tabs"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 6 }}
                                    transition={{ duration: 0.25, ease: "easeOut" }}
                                    className="w-full"
                                >
                                    <OfferStatusTabs />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* RIGHT: Search (Always Visible) */}
                    <div className="w-full sm:max-w-md shrink-0">
                        <OfferSearchBar />
                    </div>
                </div>

                {/* Table or Empty State */}
                {!offers || offers.length === 0 ? (
                    <div className="rounded-xl border border-border/50 bg-white p-12 text-center">
                        <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
                        <h3 className="mt-4 text-lg font-semibold">Kayıt Bulunamadı</h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Bu filtreye uygun teklif bulunamadı. Farklı bir filtre seçin veya yeni bir teklif oluşturun.
                        </p>
                    </div>
                ) : (
                    <div className="rounded-xl border border-border/50 bg-white overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                            <Table className="w-full table-fixed min-w-[1100px]">
                                <TableHeader className="bg-zinc-50/50">
                                    <TableRow className="h-10 hover:bg-transparent border-b border-zinc-200">
                                        <TableHead className="w-[3%] text-center px-3">
                                            <div className="flex justify-center items-center">
                                                <div
                                                    role="checkbox"
                                                    aria-checked={isAllSelected}
                                                    tabIndex={0}
                                                    className={cn(
                                                        "size-4 rounded flex items-center justify-center cursor-pointer transition-all duration-150 border",
                                                        isAllSelected
                                                            ? "bg-zinc-900 border-zinc-900 text-white shadow-sm"
                                                            : "bg-white border-zinc-300 hover:border-zinc-400 hover:bg-zinc-50"
                                                    )}
                                                    aria-label="Select all eligible rows"
                                                    onClick={() => handleSelectAll(!isAllSelected)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleSelectAll(!isAllSelected)}
                                                >
                                                    {isAllSelected && <Check className="size-2.5 stroke-[4]" />}
                                                </div>
                                            </div>
                                        </TableHead>
                                        <SortableHeader
                                            label="Müşteri & Teklif"
                                            sortKey="customer"
                                            sortConfig={sortConfig}
                                            onSort={handleSort}
                                            className="font-semibold text-zinc-900 text-[12px] px-3 w-[35%]"
                                        />
                                        <SortableHeader
                                            label="Teklif No"
                                            sortKey="offerNumber"
                                            sortConfig={sortConfig}
                                            onSort={handleSort}
                                            className="font-semibold text-zinc-900 text-[12px] px-3 w-[15%]"
                                        />
                                        <SortableHeader
                                            label="Düzenleme Tarihi"
                                            sortKey="date"
                                            sortConfig={sortConfig}
                                            onSort={handleSort}
                                            align="center"
                                            className="font-semibold text-zinc-900 text-[12px] px-3 w-[12.5%]"
                                        />
                                        <SortableHeader
                                            label="Geçerlilik Tarihi"
                                            sortKey="validUntil"
                                            sortConfig={sortConfig}
                                            onSort={handleSort}
                                            align="center"
                                            className="font-semibold text-zinc-900 text-[12px] px-3 w-[12.5%] whitespace-nowrap"
                                        />
                                        <SortableHeader
                                            label="Tutar"
                                            sortKey="grandTotal"
                                            sortConfig={sortConfig}
                                            onSort={handleSort}
                                            align="right"
                                            className="font-semibold text-zinc-900 text-[12px] px-3 w-[12.5%]"
                                        />
                                        <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[12.5%]">Durum</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sortedOffers.map((offer) => {
                                        const isSelected = selectedIds.includes(offer.id);
                                        const statusLocked = isStatusLocked(offer);
                                        const colors = statusIconColors[offer.status] || statusIconColors.DRAFT;

                                        return (
                                            <TableRow
                                                key={offer.id}
                                                className={cn("h-12 max-h-12 hover:bg-muted/50 cursor-pointer transition-colors group", isSelected && "bg-muted/50")}
                                                onClick={() => router.push(`/offers/${offer.id}`)}
                                            >
                                                <TableCell className="w-[3%] py-1.5 px-3">
                                                    <div className="flex justify-center items-center">
                                                        <div
                                                            role="checkbox"
                                                            aria-checked={isSelected}
                                                            aria-label="Select row"
                                                            className={cn(
                                                                // All rows freely selectable — no cursor-not-allowed
                                                                "size-7 rounded-md flex items-center justify-center transition-all duration-150 cursor-pointer",
                                                                isSelected
                                                                    ? cn(colors.active, "text-white shadow-sm")
                                                                    : cn(colors.bg, colors.text, colors.hover)
                                                            )}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleSelect(offer.id); // Always allowed
                                                            }}
                                                        >
                                                            {isSelected ? (
                                                                <Check className="size-3.5" />
                                                            ) : (
                                                                (() => { const Icon = getRowIcon(offer.status); return <Icon className="size-3.5 text-inherit" />; })()
                                                            )}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-1.5 px-3">
                                                    <div className="flex flex-col justify-center leading-tight">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <span
                                                                className="block truncate font-bold text-[15px] text-zinc-900"
                                                                title={offer.contact.name}
                                                            >
                                                                {offer.contact.name}
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-row items-center gap-2 min-w-0">
                                                            <Badge variant="outline" className="h-[22px] px-3 py-0 text-[11px] font-medium bg-white text-zinc-600 border-zinc-200 rounded-full flex-shrink-0 w-fit min-w-max max-w-[200px] xl:max-w-[300px] justify-start truncate" title={offer.title || 'Satış Teklifi'}>
                                                                <Pencil className="w-3 h-3 text-zinc-400 mr-1 shrink-0" />
                                                                <span className="truncate">{offer.title || 'Satış Teklifi'}</span>
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-1.5 px-3">
                                                    <div className="flex items-center">
                                                        {offer.offerNumber ? (
                                                            <Badge variant="outline" className="h-6 px-2.5 py-0.5 text-[11px] font-mono font-medium bg-zinc-100 text-zinc-600 border-zinc-200 rounded-full shrink-0 flex items-center">
                                                                <FileSignature className="w-3 h-3 text-zinc-400 mr-1.5 shrink-0" />
                                                                {offer.offerNumber}
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-muted-foreground">-</span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground text-[11px] whitespace-nowrap py-1.5 px-3 text-center">
                                                    {format(new Date(offer.date), "d MMM yyyy", { locale: tr })}
                                                </TableCell>
                                                <TableCell className={cn(
                                                    "text-[11px] transition-colors whitespace-nowrap px-3 text-center",
                                                    new Date(offer.validUntil) < new Date() && offer.status !== 'ACCEPTED' && offer.status !== 'CONVERTED'
                                                        ? "text-red-600 font-medium"
                                                        : "text-muted-foreground"
                                                )}>
                                                    {format(new Date(offer.validUntil), "d MMM yyyy", { locale: tr })}
                                                </TableCell>
                                                <TableCell className="text-right font-semibold text-sm text-zinc-900 py-1.5 px-3">
                                                    {formatCurrency(offer.grandTotal, (offer as any).currency)}
                                                </TableCell>
                                                <TableCell className="text-center py-1.5 px-3">
                                                    {getStatusBadge(offer.status)}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
            </div>

            {/* Modals placed outside main container layout logic */}
            <CategoryQuickCreateDialog
                open={quickCategoryOpen}
                onOpenChange={setQuickCategoryOpen}
                initialName={quickCategoryInitialName}
                type="SALE"
                onSuccess={(cat) => {
                    setBulkMenuData((prev) => ({
                        ...prev,
                        salesCategories: [...prev.salesCategories, { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon } as unknown as BulkMenuCategory]
                    }));
                    handleBulkFieldUpdate("salesCategoryId", cat.id);
                }}
            />

            <CategoryQuickCreateDialog
                open={quickPersonnelOpen}
                onOpenChange={setQuickPersonnelOpen}
                initialName={quickPersonnelInitialName}
                type="EMPLOYEE"
                onSuccess={(cat) => {
                    setBulkMenuData((prev) => ({
                        ...prev,
                        personnel: [...prev.personnel, { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon } as unknown as BulkMenuCategory]
                    }));
                    handleBulkFieldUpdate("personnelId", cat.id);
                }}
            />
        </>
    );
}

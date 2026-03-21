"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { format, isBefore, startOfDay } from "date-fns";
import { tr } from "date-fns/locale";
import { FileText, CheckCircle2, Pencil, FileSignature, ChevronDown, ChevronUp, ChevronsUpDown, Receipt } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "@/components/ui/dynamic-icon";

import { InvoiceStatusTabs } from "./invoice-status-tabs";
import { InvoiceSearchBar } from "./invoice-search-bar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { bulkUpdateInvoices } from "@/lib/actions/invoices";
import { Printer, Tag, User, Calendar as CalendarIcon, CheckCircle, MoreHorizontal, Archive, Trash2, X, Check, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { CreatableCombobox } from "@/components/ui/creatable-combobox";
import { CategoryQuickCreateDialog } from "@/components/categories/category-quick-create-dialog";
import { getPaymentThreshold } from "@/lib/utils/payment-utils";
import { TahsilatModal, type TahsilatInvoice } from "@/components/invoices/tahsilat-modal";

interface Invoice {
    id: string;
    invoiceNumber: string;
    title?: string | null;
    date: Date;
    dueDate?: Date | null;
    grandTotal: any;
    paidAmount?: number;
    remainingBalance?: number;
    status?: string;
    currency?: string;
    contact: {
        name: string;
    };
    salesCategory?: {
        name: string;
        icon?: string | null;
        color?: string | null;
    } | null;
    personnel?: {
        name: string;
        icon?: string | null;
        color?: string | null;
    } | null;
    [key: string]: any;
}

interface InvoicesTableProps {
    invoices: Invoice[];
    accounts: Array<{
        id: string;
        name: string;
        type: string;
    }>;
    salesCategories?: Array<{ id: string; name: string; color?: string | null; icon?: string | null }>;
    personnel?: Array<{ id: string; name: string; color?: string | null; icon?: string | null }>;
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
                isActive ? "text-emerald-600" : "text-muted-foreground hover:text-foreground"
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

export function InvoicesTable({ invoices, accounts, salesCategories = [], personnel = [] }: InvoicesTableProps) {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    // Hızlı Kategori & Personel Modalı State (Bulk Menu İçin)
    const [quickCategoryOpen, setQuickCategoryOpen] = useState(false);
    const [quickCategoryInitialName, setQuickCategoryInitialName] = useState("");
    const [quickPersonnelOpen, setQuickPersonnelOpen] = useState(false);
    const [quickPersonnelInitialName, setQuickPersonnelInitialName] = useState("");

    // Tahsilat Modal State
    const [tahsilatOpen, setTahsilatOpen] = useState(false);
    const [tahsilatInvoice, setTahsilatInvoice] = useState<TahsilatInvoice | null>(null);

    function openTahsilat() {
        if (selectedIds.length !== 1) {
            toast.info("Tahsilat eklemek için lütfen tek bir fatura seçin.");
            return;
        }
        const inv = invoices.find(i => i.id === selectedIds[0]);
        if (!inv) return;
        setTahsilatInvoice(inv as TahsilatInvoice);
        setTahsilatOpen(true);
    }

    // Optimistic Local State for Inline Creation
    const [localSalesCategories, setLocalSalesCategories] = useState(salesCategories || []);
    const [localPersonnel, setLocalPersonnel] = useState(personnel || []);

    // Calendar Popover State
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);

    // Sorting State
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
    const sortedInvoices = useMemo(() => {
        const sortableInvoices = [...invoices];
        
        sortableInvoices.sort((a, b) => {
            const direction = sortConfig.direction === "asc" ? 1 : -1;
            
            switch (sortConfig.key) {
                case "invoiceNumber":
                    return direction * (a.invoiceNumber || "").localeCompare(b.invoiceNumber || "");
                case "customer":
                    return direction * (a.contact?.name || "").localeCompare(b.contact?.name || "");
                case "date":
                    return direction * (new Date(a.date).getTime() - new Date(b.date).getTime());
                case "dueDate": {
                    const aDate = a.dueDate ? new Date(a.dueDate).getTime() : 0;
                    const bDate = b.dueDate ? new Date(b.dueDate).getTime() : 0;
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
        
        return sortableInvoices;
    }, [invoices, sortConfig]);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedIds(invoices.map((i) => i.id));
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelect = (id: string) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleBulkUpdate = async (field: string, value: any) => {
        setLoading("bulk-update");
        const data: any = {};
        if (field === "category") data.categoryId = value;
        if (field === "personnel") data.assigneeId = value;
        if (field === "dueDate") data.dueDate = value;
        if (field === "paymentTerms") {
            data.paymentTerms = value;
            if (value === "uncertain") data.dueDate = null;
        }

        try {
            const result = await bulkUpdateInvoices(selectedIds, data);
            if (result.success) {
                const updatedField = field === "category" ? "kategorisi" :
                    field === "personnel" ? "sorumlusu" :
                        field === "dueDate" || field === "paymentTerms" ? "vade tarihi" : "faturası";
                toast.success(`${selectedIds.length} faturanın ${updatedField} güncellendi!`);
                setSelectedIds([]); // Clear selection to exit bulk mode
            } else {
                toast.error(result.error);
            }
        } catch (error) {
            toast.error("Bir hata oluştu.");
        } finally {
            setLoading(null);
            setIsCalendarOpen(false); // Close popover if open
        }
    };

    const formatCurrency = (value: any) => {
        const formatted = new Intl.NumberFormat("tr-TR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(Number(value));

        return `${formatted} ₺`;
    };

    const getStatusBadge = (invoice: Invoice) => {
        const baseClass = "h-6 px-2 py-0 text-[11px] font-medium border shadow-none shrink-0 inline-flex items-center justify-center min-w-[70px]";
        const status = invoice.status;

        if (status === "CANCELLED") {
            return (
                <Badge className={cn(baseClass, "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50 italic")}>
                    İptal Edildi
                </Badge>
            );
        }

        if (status === "PAID") {
            return (
                <Badge className={cn(baseClass, "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50")}>
                    Tahsil Edildi
                </Badge>
            );
        }

        if (status === "PARTIAL") {
            return (
                <Badge className={cn(baseClass, "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50")}>
                    Kısmi Ödendi
                </Badge>
            );
        }

        // Fatura ödenmemiş durumda (UNPAID veya tanımsız)
        const today = startOfDay(new Date());

        // Eğer vadesi varsa ve bugün vade tarihinden büyükse (yani vade tarihi bugünden küçükse)
        if (invoice.dueDate) {
            const dueDate = startOfDay(new Date(invoice.dueDate));
            if (isBefore(dueDate, today)) {
                return (
                    <Badge className={cn(baseClass, "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50")}>
                        Vadesi Geçti
                    </Badge>
                );
            }
        }

        // Bekliyor: Vade tarihi yok veya henüz vadesi geçmemiş (Bugüne eşit veya ileride)
        return (
            <Badge className={cn(baseClass, "bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-50")}>
                Bekliyor
            </Badge>
        );
    };

    const isAllSelected = invoices.length > 0 && selectedIds.length === invoices.length;

    const isPaymentDisabled = selectedIds.some(id => {
        const inv = invoices.find(i => i.id === id);
        if (!inv) return false;
        if (inv.status === "PAID") return true;
        const remaining = inv.remainingBalance ?? (Number(inv.grandTotal) - (inv.paidAmount ?? 0));
        const threshold = getPaymentThreshold(inv.currency);
        return remaining <= threshold;
    });

    // --- BULK ACTION BAR COMPONENT ---
    const BulkActionBar = () => (
        <div className="flex items-center gap-1.5 py-1 px-1.5 bg-background/80 backdrop-blur-md border border-border/60 rounded-xl shadow-sm shadow-black/5">
            <div className="px-3 h-9 flex items-center bg-zinc-100/80 border border-zinc-200/60 rounded-lg text-sm font-medium text-zinc-700 shrink-0 gap-1.5">
                <span className="text-zinc-900 font-semibold">{selectedIds.length}</span>
                <span className="text-zinc-500 font-normal">seçili</span>
            </div>

            {/* Kategori Değiştir (Glassmorphic Inline Creation) */}
            <div className="relative">
                <CreatableCombobox
                    options={[
                        { label: "- Kategoriyi Temizle", value: "CLEAR", color: null, icon: null },
                        ...localSalesCategories.map((c: any) => ({
                            label: c.name,
                            value: c.id,
                            color: c.color,
                            icon: c.icon
                        }))
                    ]}
                    value={undefined} // Toplu işlem menüsünde sabit bir seçili değer görünmez
                    onChange={(val) => {
                        if (!val) return;
                        if (val === "CLEAR") {
                            handleBulkUpdate("category", null);
                        } else {
                            handleBulkUpdate("category", val);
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
                            return <div className="flex items-center gap-2 text-muted-foreground">- Kategoriyi Temizle</div>;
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
                                {opt.icon && <DynamicIcon name={opt.icon} className="size-3.5" />}
                                <span className="text-xs font-medium">{opt.label}</span>
                            </div>
                        );
                    }}
                />
            </div>

            {/* Sorumlu Değiştir (Glassmorphic Inline Creation) */}
            <div className="relative">
                <CreatableCombobox
                    options={[
                        { label: "- Sorumluyu Temizle", value: "CLEAR", color: null, icon: null },
                        ...localPersonnel.map((p: any) => ({
                            label: p.name,
                            value: p.id,
                            color: p.color,
                            icon: p.icon
                        }))
                    ]}
                    value={undefined} // Toplu işlem menüsünde sabit bir seçili değer görünmez
                    onChange={(val) => {
                        if (!val) return;
                        if (val === "CLEAR") {
                            handleBulkUpdate("personnel", null);
                        } else {
                            handleBulkUpdate("personnel", val);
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
                            return <div className="flex items-center gap-2 text-muted-foreground">- Sorumluyu Temizle</div>;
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
                                {opt.icon && <DynamicIcon name={opt.icon} className="size-3.5" />}
                                <span className="text-xs font-medium">{opt.label}</span>
                            </div>
                        );
                    }}
                />
            </div>

            <div className="w-px h-8 bg-border mx-1 shrink-0" />

            {/* Print */}
            <Button variant="ghost" size="sm" className="h-9 px-3 text-zinc-600 gap-2 font-medium hover:bg-zinc-100/80 hover:text-zinc-900" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5 text-muted-foreground" />
                Yazdır
            </Button>

            <div
                title={isPaymentDisabled ? "Seçili faturalardan biri veya birkaçı zaten ödenmiş." : undefined}
                className={cn(isPaymentDisabled && "cursor-not-allowed")}
            >
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className={cn(
                        "h-9 px-3 gap-2 font-medium",
                        isPaymentDisabled 
                            ? "text-muted-foreground opacity-50 pointer-events-none" 
                            : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50/80"
                    )} 
                    onClick={openTahsilat}
                    disabled={isPaymentDisabled}
                >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Tahsilat Ekle
                </Button>
            </div>

            {/* Vade Tarihi - Full Clone of Form UI */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-9 px-3 text-zinc-600 gap-2 font-medium hover:bg-zinc-100/80 hover:text-zinc-900">
                        <CalendarClock className="w-3.5 h-3.5 text-muted-foreground" />
                        Vade Belirle
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[200px]">
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "uncertain")}>
                        Vade Tarihi Belirsiz
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "0")}>
                        Peşin (Aynı Gün)
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "7")}>
                        7 Gün Vadeli
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "15")}>
                        15 Gün Vadeli
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "30")}>
                        30 Gün Vadeli
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "45")}>
                        45 Gün Vadeli
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("paymentTerms", "60")}>
                        60 Gün Vadeli
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />

                    {/* Trigger DatePickerWheel for Custom Date */}
                    <div className="p-1">
                        <DatePickerWheel
                            value={undefined}
                            onChange={(date) => {
                                if (date) handleBulkUpdate("dueDate", date);
                            }}
                            placeholder="Özel Tarih Belirle"
                            className="w-full h-8 px-2 text-xs font-normal border-none shadow-none justify-start hover:bg-accent"
                        />
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex-1" />

            {/* More Options */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-zinc-600 hover:bg-zinc-100/80">
                        <MoreHorizontal className="w-4 h-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[180px]">
                    <DropdownMenuItem onClick={() => toast.info("Arşivleme modülü yakında eklenecek.")}>
                        <Archive className="mr-2 h-4 w-4 text-muted-foreground" />
                        <span>Arşivle</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-700" onClick={() => toast.info("Gelişmiş silme modülü yakında eklenecek.")}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Faturayı Sil</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Cancel Selection */}
            <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:bg-zinc-100/80 shrink-0" onClick={() => setSelectedIds([])}>
                <X className="w-4 h-4" />
            </Button>
        </div>
    );

    return (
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
                                <InvoiceStatusTabs salesCategories={salesCategories} personnel={personnel} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* RIGHT: Search */}
                <div className="w-full sm:max-w-md shrink-0">
                    <InvoiceSearchBar />
                </div>
            </div>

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
                                            onClick={() => handleSelectAll(!isAllSelected)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSelectAll(!isAllSelected)}
                                        >
                                            {isAllSelected && <Check className="size-2.5 stroke-[4]" />}
                                        </div>
                                    </div>
                                </TableHead>
                                <SortableHeader
                                    label="Müşteri & Fatura"
                                    sortKey="customer"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[34%]"
                                />
                                <SortableHeader
                                    label="Fatura No"
                                    sortKey="invoiceNumber"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[11%]"
                                />
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[15%]">Kategori</TableHead>
                                <SortableHeader
                                    label="Düzenleme Tarihi"
                                    sortKey="date"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="center"
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[10%]"
                                />
                                <SortableHeader
                                    label="Vade Tarihi"
                                    sortKey="dueDate"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="center"
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[10%]"
                                />
                                <SortableHeader
                                    label="Kalan Meblağ"
                                    sortKey="grandTotal"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="right"
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[10%]"
                                />
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[10%]">Durum</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedInvoices.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-64 align-middle">
                                        <div className="flex flex-col items-center justify-center py-20 text-center">
                                            <div className="bg-muted/50 p-4 rounded-full mb-4">
                                                <Receipt className="w-10 h-10 text-muted-foreground" />
                                            </div>
                                            <h3 className="text-lg font-semibold text-foreground mb-1">Henüz Fatura Bulunmuyor</h3>
                                            <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-6">
                                                Sisteme henüz bir satış faturası eklenmemiş. Sağ üstten veya aşağıdaki butonu kullanarak ilk faturanızı hemen oluşturabilirsiniz.
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                sortedInvoices.map((invoice) => {
                                    const isSelected = selectedIds.includes(invoice.id);
                                    return (
                                        <TableRow
                                            key={invoice.id}
                                            className={cn("h-12 max-h-12 hover:bg-muted/50 cursor-pointer transition-colors group", isSelected && "bg-muted/50")}
                                            onClick={() => router.push(`/invoices/${invoice.id}`)}
                                        >
                                            <TableCell className="w-[3%] py-1.5 px-3">
                                                <div className="flex justify-center items-center">
                                                    <div
                                                        role="checkbox"
                                                        aria-checked={isSelected}
                                                        className={cn(
                                                            "size-7 rounded-md flex items-center justify-center cursor-pointer transition-all duration-150",
                                                            isSelected
                                                                ? "bg-emerald-600 text-white shadow-sm"
                                                                : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                                        )}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleSelect(invoice.id);
                                                        }}
                                                    >
                                                        {isSelected ? (
                                                            <Check className="size-3.5" />
                                                        ) : (
                                                            <FileText className="size-3.5 text-emerald-600" />
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-1.5 px-3">
                                                <div className="flex flex-col justify-center leading-tight">
                                                    <div className="flex items-center gap-2 mb-1.5">
                                                        <span
                                                            className="block truncate font-bold text-[15px] text-zinc-900"
                                                            title={invoice.contact?.name}
                                                        >
                                                            {invoice.contact?.name}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-row items-center gap-2 min-w-0">
                                                        <Badge variant="outline" className="h-[22px] px-3 py-0 text-[11px] font-medium bg-white text-zinc-600 border-zinc-200 rounded-full flex-shrink-0 w-fit min-w-max max-w-[200px] xl:max-w-[300px] justify-start truncate" title={invoice.title || 'Satış Faturası'}>
                                                            <Pencil className="w-3 h-3 text-zinc-400 mr-1 shrink-0" />
                                                            <span className="truncate">{invoice.title || 'Satış Faturası'}</span>
                                                        </Badge>

                                                        {/* Sorumlu (Personnel) Pill */}
                                                        {invoice.personnel && (
                                                            <>
                                                                <span className="text-zinc-300 mx-0.5">|</span>
                                                                <div
                                                                    className="flex items-center gap-1.5 max-w-[130px] truncate border px-2 py-0.5 rounded-md text-[10px] font-medium"
                                                                    style={{
                                                                        backgroundColor: invoice.personnel.color ? `${invoice.personnel.color}1A` : 'var(--muted)',
                                                                        color: invoice.personnel.color || 'var(--foreground)',
                                                                        borderColor: invoice.personnel.color ? `${invoice.personnel.color}33` : 'var(--border)'
                                                                    }}
                                                                    title={`Sorumlu: ${invoice.personnel.name}`}
                                                                >
                                                                    {invoice.personnel.icon && (
                                                                        <DynamicIcon name={invoice.personnel.icon} className="w-3 h-3 shrink-0" />
                                                                    )}
                                                                    <span className="truncate">{invoice.personnel.name}</span>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-1.5 px-3">
                                                <div className="flex items-center">
                                                    {invoice.invoiceNumber ? (
                                                        <Badge variant="outline" className="h-6 px-2 py-0 text-[11px] font-mono font-medium bg-zinc-100 text-zinc-600 border-zinc-200 rounded-full shrink-0 flex items-center">
                                                            <FileSignature className="w-3 h-3 text-zinc-400 mr-1.5 shrink-0" />
                                                            {invoice.invoiceNumber}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-muted-foreground">-</span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-1.5 px-3">
                                                <div className="flex items-center overflow-hidden">
                                                    {invoice.salesCategory ? (
                                                        <Badge
                                                            variant="outline"
                                                            className="h-6 px-2 py-0 text-[11px] font-medium shrink-0"
                                                            style={{
                                                                backgroundColor: `${invoice.salesCategory.color || '#e2e8f0'}15`,
                                                                color: invoice.salesCategory.color || '#475569',
                                                                borderColor: `${invoice.salesCategory.color || '#e2e8f0'}30`
                                                            }}
                                                        >
                                                            <DynamicIcon name={invoice.salesCategory.icon} className="size-3 mr-1 shrink-0" />
                                                            <span>{invoice.salesCategory.name}</span>
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="h-6 px-2 py-0 text-[11px] text-muted-foreground bg-gray-50 border-zinc-200">
                                                            Kategorisiz
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-[11px] whitespace-nowrap py-1.5 px-3 text-center">
                                                {format(new Date(invoice.date), "d MMM yyyy", { locale: tr })}
                                            </TableCell>
                                            <TableCell className={cn(
                                                "text-[11px] transition-colors whitespace-nowrap px-3 text-center",
                                                invoice.dueDate && new Date(invoice.dueDate) < new Date() && invoice.status !== 'PAID'
                                                    ? "text-red-600 font-medium"
                                                    : "text-muted-foreground"
                                            )}>
                                                <div className="flex flex-col leading-tight">
                                                    {invoice.dueDate ? (
                                                        <>
                                                            <span>{format(new Date(invoice.dueDate), "d MMM yyyy", { locale: tr })}</span>
                                                            {invoice.status !== 'PAID' && (
                                                                <span className={cn(
                                                                    "text-[10px] font-normal",
                                                                    new Date(invoice.dueDate) < new Date(new Date().setHours(0, 0, 0, 0))
                                                                        ? "text-red-500"
                                                                        : "text-muted-foreground/60"
                                                                )}>
                                                                    {(() => {
                                                                        const today = new Date();
                                                                        today.setHours(0, 0, 0, 0);
                                                                        const dDate = new Date(invoice.dueDate);
                                                                        dDate.setHours(0, 0, 0, 0);
                                                                        const diffDays = Math.ceil((dDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                                                                        if (diffDays < 0) return `(${Math.abs(diffDays)} gün gecikti)`;
                                                                        if (diffDays === 0) return "(Bugün)";
                                                                        return `(${diffDays} gün kaldı)`;
                                                                    })()}
                                                                </span>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <span>-</span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right py-1.5 px-3">
                                                {invoice.status === "PAID" ? (
                                                    <span className="font-medium text-sm text-zinc-400">
                                                        {formatCurrency(invoice.grandTotal)}
                                                    </span>
                                                ) : invoice.status === "PARTIAL" ? (
                                                    <div className="flex flex-col items-end gap-[1px]">
                                                        <div className="flex items-center justify-end w-full min-w-[140px]">
                                                            <span className="font-semibold text-[13px] text-zinc-900 leading-none">
                                                                {formatCurrency(invoice.remainingBalance ?? (invoice.grandTotal - (invoice.paidAmount ?? 0)))}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between w-full mt-[2px]">
                                                            <span className="text-[10px] text-muted-foreground/70 font-medium">Tahsil Edilen:</span>
                                                            <span className="text-[10px] font-medium text-emerald-600/90 leading-none">
                                                                {formatCurrency(invoice.paidAmount ?? 0)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between w-full">
                                                            <span className="text-[10px] text-muted-foreground/70 font-medium">Toplam Tutar:</span>
                                                            <span className="text-[10px] font-medium text-muted-foreground leading-none">
                                                                {formatCurrency(invoice.grandTotal)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="font-semibold text-sm text-zinc-900">
                                                        {formatCurrency(invoice.grandTotal)}
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-center py-1.5 px-3">
                                                {getStatusBadge(invoice)}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Modals placed outside main container layout logic */}
            <CategoryQuickCreateDialog
                open={quickCategoryOpen}
                onOpenChange={setQuickCategoryOpen}
                initialName={quickCategoryInitialName}
                type="SALE"
                onSuccess={(cat) => {
                    setLocalSalesCategories((prev: any) => [...prev, { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon }]);
                    handleBulkUpdate("category", cat.id);
                }}
            />

            <CategoryQuickCreateDialog
                open={quickPersonnelOpen}
                onOpenChange={setQuickPersonnelOpen}
                initialName={quickPersonnelInitialName}
                type="EMPLOYEE"
                onSuccess={(cat) => {
                    setLocalPersonnel((prev: any) => [...prev, { id: cat.id, name: cat.name, color: cat.color, icon: cat.icon }]);
                    handleBulkUpdate("personnel", cat.id);
                }}
            />

            <TahsilatModal
                open={tahsilatOpen}
                onClose={() => setTahsilatOpen(false)}
                invoice={tahsilatInvoice}
                accounts={accounts}
                onSuccess={() => {
                    setSelectedIds([]);
                    router.refresh();
                }}
            />
        </div>
    );
}


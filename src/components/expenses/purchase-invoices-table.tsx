"use client";

import { useState } from "react";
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
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { FileText, CheckCircle2, Pencil, FileSignature } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "@/components/ui/dynamic-icon";

import { PurchaseInvoiceStatusTabs } from "./purchase-invoice-status-tabs";
import { PurchaseInvoiceSearchBar } from "./purchase-invoice-search-bar";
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

interface PurchaseInvoicesTableProps {
    invoices: Invoice[];
    accounts: Array<{
        id: string;
        name: string;
        type: string;
    }>;
    salesCategories?: Array<{ id: string; name: string; color?: string | null; icon?: string | null }>;
    personnel?: Array<{ id: string; name: string; color?: string | null; icon?: string | null }>;
}

export function PurchaseInvoicesTable({ invoices, accounts, salesCategories = [], personnel = [] }: PurchaseInvoicesTableProps) {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    // Calendar Popover State
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);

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

    const getStatusBadge = (status?: string) => {
        const baseClass = "h-6 px-2 py-0 text-[11px] font-medium border shadow-none shrink-0 inline-flex items-center justify-center min-w-[70px]";
        switch (status) {
            case "PAID":
                return (
                    <Badge className={cn(baseClass, "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50")}>
                        Ödendi
                    </Badge>
                );
            case "PARTIAL":
                return (
                    <Badge className={cn(baseClass, "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50")}>
                        Kısmi Ödendi
                    </Badge>
                );
            case "UNPAID":
            default:
                return (
                    <Badge className={cn(baseClass, "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50")}>
                        Ödenmedi
                    </Badge>
                );
        }
    };

    const isAllSelected = invoices.length > 0 && selectedIds.length === invoices.length;

    // --- BULK ACTION BAR COMPONENT ---
    const BulkActionBar = () => (
        <div className="flex items-center gap-1 animate-in fade-in slide-in-from-left-2 duration-300 py-1 px-1.5 bg-zinc-50 border border-zinc-200 rounded-lg shadow-sm">
            <div className="px-3 h-10 flex items-center bg-white border border-zinc-200 rounded-md text-sm font-medium text-zinc-700 shadow-sm mr-1 shrink-0">
                {selectedIds.length} seçili
            </div>

            {/* Kategori Değiştir */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-10 px-3 text-zinc-600 font-medium text-sm">
                        <Tag className="w-4 h-4 mr-2 text-muted-foreground" />
                        Kategori Değiştir
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[200px]">
                    <DropdownMenuLabel>Kategori Seçin</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("category", null)}>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            - Kategoriyi Temizle
                        </div>
                    </DropdownMenuItem>
                    {salesCategories.map((cat) => (
                        <DropdownMenuItem key={cat.id} onClick={() => handleBulkUpdate("category", cat.id)} className="cursor-pointer">
                            <div
                                className="flex items-center gap-2 px-2 py-1 rounded-md w-full"
                                style={{
                                    backgroundColor: `${cat.color || '#e2e8f0'}15`,
                                    color: cat.color || '#475569',
                                    borderColor: `${cat.color || '#e2e8f0'}30`,
                                    borderWidth: '1px'
                                }}
                            >
                                <DynamicIcon name={cat.icon} className="size-3.5" />
                                <span className="text-xs font-medium">{cat.name}</span>
                            </div>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Sorumlu Değiştir */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-10 px-3 text-zinc-600 font-medium text-sm">
                        <User className="w-4 h-4 mr-2 text-muted-foreground" />
                        Sorumlu Değiştir
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[200px]">
                    <DropdownMenuLabel>Sorumlu Seçin</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleBulkUpdate("personnel", null)}>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            - Sorumluyu Temizle
                        </div>
                    </DropdownMenuItem>
                    {personnel.map((p) => (
                        <DropdownMenuItem key={p.id} onClick={() => handleBulkUpdate("personnel", p.id)} className="cursor-pointer">
                            <div
                                className="flex items-center gap-2 px-2 py-1 rounded-md w-full"
                                style={{
                                    backgroundColor: `${p.color || '#64748b'}15`,
                                    color: p.color || '#475569',
                                    borderColor: `${p.color || '#64748b'}30`,
                                    borderWidth: '1px'
                                }}
                            >
                                <DynamicIcon name={p.icon} className="size-3.5" />
                                <span className="text-xs font-medium">{p.name}</span>
                            </div>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <div className="w-[1px] h-8 bg-zinc-200 mx-1" />

            {/* Print */}
            <Button variant="ghost" className="h-10 px-3 text-zinc-600 hover:text-zinc-900 text-sm" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-2" />
                Yazdır
            </Button>

            <Button variant="ghost" className="h-10 px-3 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 text-sm" onClick={() => toast.info("Ödeme modülü yakında eklenecek.")}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Tahsil Edildi
            </Button>

            {/* Vade Tarihi - Full Clone of Form UI */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-10 px-3 text-amber-600 hover:text-amber-700 hover:bg-amber-600/10 text-sm">
                        <CalendarClock className="w-4 h-4 mr-2 text-amber-500" />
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

            {/* More Options */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-600">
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
            <Button variant="ghost" size="icon" className="h-10 w-10 ml-auto text-muted-foreground hover:bg-zinc-100" onClick={() => setSelectedIds([])}>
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
                    {selectedIds.length > 0 ? (
                        <BulkActionBar />
                    ) : (
                        <PurchaseInvoiceStatusTabs salesCategories={salesCategories} personnel={personnel} />
                    )}
                </div>

                {/* RIGHT: Search */}
                <div className="w-full sm:max-w-md shrink-0">
                    <PurchaseInvoiceSearchBar />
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
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[34%]">Tedarikçi &amp; Fatura</TableHead>
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[11%]">Fatura No</TableHead>
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[15%]">Kategori</TableHead>
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[10%]">Düzenleme Tarihi</TableHead>
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[10%]">Vade Tarihi</TableHead>
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-right w-[10%]">Toplam</TableHead>
                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[10%]">Durum</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {invoices.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                        Henüz fatura oluşturulmamış.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                invoices.map((invoice) => {
                                    const isSelected = selectedIds.includes(invoice.id);
                                    return (
                                        <TableRow
                                            key={invoice.id}
                                            className={cn("h-12 max-h-12 hover:bg-muted/50 cursor-pointer transition-colors group", isSelected && "bg-muted/50")}
                                            onClick={() => router.push(`/expenses/invoices/${invoice.id}`)}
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
                                                        <Badge variant="outline" className="h-[22px] px-3 py-0 text-[11px] font-medium bg-white text-zinc-600 border-zinc-200 rounded-full flex-shrink-0 w-fit min-w-max max-w-[200px] xl:max-w-[300px] justify-start truncate" title={invoice.title || 'Alış Faturası'}>
                                                            <Pencil className="w-3 h-3 text-zinc-400 mr-1 shrink-0" />
                                                            <span className="truncate">{invoice.title || 'Alış Faturası'}</span>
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
                                            <TableCell className="text-right font-semibold text-sm text-zinc-900 py-1.5 px-3">
                                                {formatCurrency(invoice.grandTotal)}
                                            </TableCell>
                                            <TableCell className="text-center py-1.5 px-3">
                                                {getStatusBadge(invoice.status)}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}


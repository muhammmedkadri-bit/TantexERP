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
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Checkbox } from "@/components/ui/checkbox";
import { FileText, Eye, MoreHorizontal, RefreshCw, Pencil, Trash2, CheckCircle2, Check, FileSignature } from "lucide-react";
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
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { convertOfferToInvoice, updateOfferStatus, updateOfferStatusBulk } from "@/lib/actions/offers";
import { toast } from "sonner";
import { OfferStatusTabs } from "./offer-status-tabs";
import { OfferSearchBar } from "./offer-search-bar";
import { useRouter } from "next/navigation";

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
    SENT: { bg: "bg-blue-50", text: "text-blue-600", hover: "hover:bg-blue-100", active: "bg-blue-600" },
    ACCEPTED: { bg: "bg-emerald-50", text: "text-emerald-600", hover: "hover:bg-emerald-100", active: "bg-emerald-600" },
    REJECTED: { bg: "bg-red-50", text: "text-red-600", hover: "hover:bg-red-100", active: "bg-red-600" },
    CONVERTED: { bg: "bg-purple-50", text: "text-purple-600", hover: "hover:bg-purple-100", active: "bg-purple-600" },
    EXPIRED: { bg: "bg-orange-50", text: "text-orange-600", hover: "hover:bg-orange-100", active: "bg-orange-600" },
    CANCELLED: { bg: "bg-zinc-100", text: "text-zinc-600", hover: "hover:bg-zinc-200", active: "bg-zinc-600" },
};

export function OffersTable({ offers }: OffersTableProps) {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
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
                return <Badge className={cn(baseClass, "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50")}>Gönderildi</Badge>;
            case "ACCEPTED":
                return <Badge className={cn(baseClass, "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50")}>Kabul Edildi</Badge>;
            case "REJECTED":
                return <Badge className={cn(baseClass, "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50")}>Reddedildi</Badge>;
            case "CONVERTED":
                return <Badge className={cn(baseClass, "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-50")}>Faturalandı</Badge>;
            case "EXPIRED":
                return <Badge className={cn(baseClass, "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50")}>Süresi Doldu</Badge>;
            case "CANCELLED":
                return <Badge className={cn(baseClass, "bg-zinc-100 text-zinc-500 border-zinc-200 hover:bg-zinc-100")}>İptal</Badge>;
            default:
                return <Badge className={baseClass}>{status}</Badge>;
        }
    };

    const handleConvertToInvoice = (offer: Offer) => {
        router.push(`/invoices/new?fromOfferId=${offer.id}`);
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


    const isAllSelected = offers.length > 0 && selectedIds.length === offers.length;
    const isSomeSelected = selectedIds.length > 0 && selectedIds.length < offers.length;

    const handleBulkStatusUpdate = async (newStatus: string) => {
        setLoading("bulk");
        const result = await updateOfferStatusBulk(selectedIds, newStatus);
        setLoading(null);

        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success("Seçili tekliflerin durumu güncellendi");
            setSelectedIds([]); // Clear selection after bulk update
            router.refresh();
        }
    };



    // ... (inside component)

    return (
        <div className="space-y-3">
            {/* Unified Toolbar — fixed height to prevent layout shift */}
            <div className="flex items-center justify-between gap-4 h-14 min-h-[56px]">
                {/* LEFT: Context Switcher (Filters OR Bulk Actions) */}
                <div className="flex-1 min-w-0 flex items-center">
                    {/* 1. Status Filter (Always Visible) */}
                    <OfferStatusTabs />

                    {/* 2. Bulk Action (Conditional) */}
                    {selectedIds.length > 0 && (
                        <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-300">
                            <Select onValueChange={handleBulkStatusUpdate}>
                                <SelectTrigger className="w-[180px] h-10 bg-background border-dashed border-primary/50 text-foreground">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-primary" />
                                        <SelectValue placeholder="Durum Değiştir" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="DRAFT">Taslak Yap</SelectItem>
                                    <SelectItem value="SENT">Cevap Bekleyen</SelectItem>
                                    <SelectItem value="ACCEPTED">Onaylandı</SelectItem>
                                    <SelectItem value="REJECTED">Reddedildi</SelectItem>
                                    <SelectItem value="CONVERTED">Faturalandı</SelectItem>
                                </SelectContent>
                            </Select>
                            <span className="text-xs text-muted-foreground hidden sm:inline-block ml-1">
                                {selectedIds.length} seçildi
                            </span>
                        </div>
                    )}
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
                                                onClick={() => handleSelectAll(!isAllSelected)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleSelectAll(!isAllSelected)}
                                            >
                                                {isAllSelected && <Check className="size-2.5 stroke-[4]" />}
                                            </div>
                                        </div>
                                    </TableHead>
                                    <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[35%]">Müşteri & Teklif</TableHead>
                                    <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[15%]">Teklif No</TableHead>
                                    <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[12.5%]">Düzenleme Tarihi</TableHead>
                                    <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center whitespace-nowrap w-[12.5%]">Geçerlilik Tarihi</TableHead>
                                    <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-right w-[12.5%]">Tutar</TableHead>
                                    <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[12.5%]">Durum</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {offers.map((offer) => {
                                    const isSelected = selectedIds.includes(offer.id);
                                    const colors = statusIconColors[offer.status] || statusIconColors.DRAFT;

                                    return (
                                        <TableRow
                                            key={offer.id}
                                            className={cn("h-12 max-h-12 hover:bg-muted/50 cursor-pointer transition-colors group", isSelected && "bg-muted/50", offer.status === 'CANCELLED' && 'opacity-60 grayscale')}
                                            onClick={() => router.push(`/offers/${offer.id}`)}
                                        >
                                            <TableCell className="w-[3%] py-1.5 px-3">
                                                <div className="flex justify-center items-center">
                                                    <div
                                                        role="checkbox"
                                                        aria-checked={isSelected}
                                                        className={cn(
                                                            "size-7 rounded-md flex items-center justify-center cursor-pointer transition-all duration-150",
                                                            isSelected
                                                                ? cn(colors.active, "text-white shadow-sm")
                                                                : cn(colors.bg, colors.text, colors.hover)
                                                        )}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleSelect(offer.id);
                                                        }}
                                                    >
                                                        {isSelected ? (
                                                            <Check className="size-3.5" />
                                                        ) : (
                                                            <FileText className="size-3.5 text-inherit" />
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
    );
}

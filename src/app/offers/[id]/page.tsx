import { getOfferById } from "@/lib/actions/offers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Edit,
    Printer,
    FileText,
    Hash,
    MoreHorizontal,
    IdCard,
    Building2,
    MapPin,
    Phone,
    Calendar,
    Package,
    ArrowRightLeft,
    Send,
    CheckCircle2,
    XCircle,
    FileCheck,
    Clock,
    Ban,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import { format, isPast, startOfDay } from "date-fns";
import { tr } from "date-fns/locale";
import { notFound } from "next/navigation";
import { DynamicBackButton } from "@/components/dynamic-back-button";
import { OfferStatusBadge } from "@/components/offers/offer-status-badge";
import { ConvertToInvoiceButton } from "@/components/offers/convert-to-invoice-button";

export const dynamic = "force-dynamic";

interface OfferDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function OfferDetailPage({ params }: OfferDetailPageProps) {
    const { id } = await params;

    const [offer] = await Promise.all([
        getOfferById(id),
    ]);

    if (!offer || "error" in offer) {
        notFound();
    }

    // --- Helper Functions ---
    const formatCurrency = (value: any, currency?: string | null) => {
        const safeCurrency =
            currency && currency.trim().length === 3
                ? currency.trim().toUpperCase()
                : "TRY";
        try {
            return new Intl.NumberFormat("tr-TR", {
                style: "currency",
                currency: safeCurrency,
            }).format(Number(value) || 0);
        } catch {
            return `${(Number(value) || 0).toFixed(2)} ${safeCurrency}`;
        }
    };

    const formatDate = (dateString?: string | Date | null) => {
        if (!dateString) return "-";
        return format(new Date(dateString), "dd MMMM yyyy", { locale: tr });
    };

    const getPaymentLabel = (term: string | null | undefined) => {
        if (!term || term === "uncertain") return "Vade Belirsiz";
        if (term === "0") return "Peşin (Aynı Gün)";
        if (term === "custom") return "Özel Tarih";
        return `${term} Gün Vadeli`;
    };

    const isExpired =
        offer.validUntil &&
        isPast(startOfDay(new Date(offer.validUntil))) &&
        offer.status !== "ACCEPTED" &&
        offer.status !== "CONVERTED";

    const statusConfig = {
        DRAFT: { color: "bg-zinc-50 text-zinc-500", icon: FileText },
        SENT: { color: "bg-blue-50 text-blue-600", icon: Send },
        ACCEPTED: { color: "bg-emerald-50 text-emerald-600", icon: CheckCircle2 },
        REJECTED: { color: "bg-rose-50 text-rose-600", icon: XCircle },
        CONVERTED: { color: "bg-emerald-50 text-emerald-600", icon: FileCheck },
        CANCELLED: { color: "bg-zinc-50 text-zinc-500", icon: Ban },
        EXPIRED: { color: "bg-amber-50 text-amber-500", icon: Clock },
    };

    const currentStatus = (offer.status as keyof typeof statusConfig) || "DRAFT";
    let config = statusConfig[currentStatus];

    // Overwrite for expired state
    if (isExpired) {
        config = statusConfig.EXPIRED;
    }

    const StatusIcon = config.icon;

    return (
        <div className="space-y-4">
            {/* Üst Navigasyon */}
            <div className="flex items-center justify-between">
                <DynamicBackButton />
                <div className="flex items-center gap-2">
                    <ConvertToInvoiceButton offerId={(offer as any).id} isConverted={!!(offer as any).convertedInvoiceId} />
                    <Button variant="outline" className="h-9 px-4" asChild>
                        <Link href={`/offers/${id}/edit`}>
                            <Edit className="h-4 w-4 mr-2 text-zinc-500" /> Düzenle
                        </Link>
                    </Button>
                    <Button variant="outline" className="h-9 px-4 hidden sm:flex">
                        <Printer className="h-4 w-4 mr-2 text-zinc-500" /> Yazdır
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-9 px-3">
                                Diğer <MoreHorizontal className="h-4 w-4 ml-2 text-zinc-500" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem className="text-destructive focus:text-destructive cursor-pointer">
                                Sil
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* ELITE HEADER: Kumanda Paneli */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 xl:gap-0 bg-white border border-zinc-200 shadow-sm rounded-xl p-5 md:p-6">

                {/* 1. SOL BÖLGE: İkon, Başlık, Teklif No, Durum Rozeti */}
                <div className="flex items-center gap-4 max-w-[50%] xl:max-w-[60%]">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${config.color}`}>
                        <StatusIcon className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col gap-2 min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight leading-snug text-zinc-900 whitespace-normal break-words">
                            {(offer as any).title || "Satış Teklifi"}
                        </h1>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <Badge variant="outline" className="px-2.5 py-0.5 font-medium bg-zinc-50 text-zinc-600 border-zinc-200 flex items-center shrink-0 text-xs">
                                <Hash className="w-3 h-3 mr-1 text-zinc-400" />
                                {(offer as any).offerNumber}
                            </Badge>
                            <OfferStatusBadge offerId={(offer as any).id} currentStatus={(offer as any).status} />
                        </div>
                    </div>
                </div>

                {/* 2. SAĞ BÖLGE: Metadata + Editable Pills */}
                <div className="flex items-center gap-6 md:gap-8 xl:gap-12 ml-auto self-center flex-wrap">
                    {/* Teklif Tarihi */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <Calendar className="w-3 h-3 text-zinc-500" /> Teklif Tarihi
                        </span>
                        <span className="text-sm font-medium text-zinc-800">{formatDate((offer as any).date)}</span>
                    </div>
                    {/* Geçerlilik Tarihi */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <Calendar className="w-3 h-3 text-zinc-500" /> Geçerlilik Tarihi
                        </span>
                        <span className={`text-sm font-medium ${isExpired ? "text-amber-600" : "text-zinc-800"}`}>
                            {formatDate((offer as any).validUntil)}
                        </span>
                    </div>
                    {/* Ödeme Planı */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <Calendar className="w-3 h-3 text-zinc-500" /> Ödeme Planı
                        </span>
                        <span className="text-sm font-medium text-zinc-800">
                            {getPaymentLabel((offer as any).paymentTerms)}
                        </span>
                    </div>
                </div>

            </div>

            {/* Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">

                {/* SOL ANA ALAN */}
                <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-6">
                    {/* Kalemler */}
                    <Card className="shadow-sm border-zinc-200 overflow-hidden">
                        <CardHeader className="px-[6px] pb-3 border-b border-zinc-100 bg-zinc-50/50">
                            <CardTitle className="text-base font-semibold text-zinc-800">
                                <div className="flex items-center gap-2 pl-4">
                                    <Package className="w-5 h-5 text-muted-foreground" />
                                    Teklif Kalemleri
                                </div>
                            </CardTitle>
                        </CardHeader>
                        <div className="px-[6px]">
                            <Table>
                                <TableHeader className="bg-transparent">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[40%] text-zinc-500 font-medium h-10">Hizmet / Ürün Adı</TableHead>
                                        <TableHead className="text-center text-zinc-500 font-medium whitespace-nowrap h-10">Miktar</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">Birim Fiyat</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">KDV</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10 pr-4 tabular-nums">Toplam</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(offer as any).items && (offer as any).items.length > 0 ? (
                                        (offer as any).items.map((item: any) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-medium py-3">
                                                    <div className="flex flex-col">
                                                        <span>{item.product?.name || item.description || "Bilinmeyen Ürün"}</span>
                                                        {item.description && item.product?.name && (
                                                            <span className="text-muted-foreground text-xs font-normal mt-0.5">{item.description}</span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center font-medium text-foreground whitespace-nowrap py-3">
                                                    {Number(item.quantity) || 0}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 tabular-nums">
                                                    {formatCurrency(item.unitPrice, (offer as any).currency)}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3">
                                                    %{Number(item.taxRate) || 0}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 pr-4 tabular-nums">
                                                    {formatCurrency(item.totalAmount, (offer as any).currency)}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                                Kalem bulunamadı.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>

                            {/* Finansal Özet */}
                            <div className="px-0 pt-2 pb-6 flex flex-col items-end w-full">
                                <div className="mt-4 pl-6 py-5 pr-4 rounded-lg border bg-zinc-50/50 w-fit min-w-[280px]">
                                    <div className="flex flex-col space-y-3 w-full">
                                        <div className="flex items-center justify-between gap-12 w-full text-sm">
                                            <span className="text-muted-foreground font-medium text-left flex-1">Ara Toplam</span>
                                            <span className="tabular-nums font-medium text-right text-foreground">
                                                {formatCurrency((offer as any).subTotal, (offer as any).currency)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-12 w-full text-sm">
                                            <span className="text-muted-foreground font-medium text-left flex-1">Toplam KDV</span>
                                            <span className="text-muted-foreground tabular-nums font-medium text-right">
                                                {formatCurrency((offer as any).taxTotal, (offer as any).currency)}
                                            </span>
                                        </div>
                                        {(Number((offer as any).discountTotal) > 0) && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">İndirimler</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">
                                                    -{formatCurrency((offer as any).discountTotal, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}
                                        {(Number((offer as any).withholdingAmount) > 0) && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Tevkifat / Kesintiler</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">
                                                    -{formatCurrency((offer as any).withholdingAmount, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}
                                        <Separator className="my-2 bg-zinc-100 w-full" />
                                        <div className="flex items-center justify-between gap-12 w-full pt-1">
                                            <span className="text-lg font-bold text-zinc-900 text-left flex-1">Genel Toplam</span>
                                            <span className="text-lg font-bold text-zinc-900 tabular-nums text-right tracking-tight">
                                                {formatCurrency((offer as any).grandTotal, (offer as any).currency)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Notlar */}
                    {(offer as any).notes && (
                        <Card className="shadow-sm border-zinc-200">
                            <CardHeader className="pb-3 border-b border-zinc-100 bg-zinc-50/50">
                                <CardTitle className="text-base font-semibold text-zinc-800">Notlar</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-4">
                                <p className="text-sm text-zinc-600 leading-relaxed">{(offer as any).notes}</p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* SAĞ KENAR ÇUBUĞU: Müşteri Kartı */}
                <div className="lg:col-span-1 flex flex-col gap-6">
                    <Card className="shadow-sm border-zinc-200">
                        <CardHeader className="pb-3 border-b border-zinc-100 bg-zinc-50/50">
                            <CardTitle className="text-zinc-600 text-base font-semibold flex items-center gap-2">
                                <IdCard className="h-4 w-4" />
                                Müşteri Bilgileri
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4">
                            <div className="flex flex-col gap-1">
                                <span className="font-semibold text-lg text-zinc-900">
                                    {(offer as any).contact?.name || "-"}
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm mt-4">
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5">
                                        <IdCard className="w-3.5 h-3.5" />VKN/TCKN
                                    </span>
                                    <span className="font-medium text-foreground">{(offer as any).contact?.taxId || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5">
                                        <Building2 className="w-3.5 h-3.5" />Vergi Dairesi
                                    </span>
                                    <span className="font-medium text-foreground">{(offer as any).contact?.taxOffice || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5" />İl
                                    </span>
                                    <span className="font-medium text-foreground">{(offer as any).contact?.city || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5" />İlçe
                                    </span>
                                    <span className="font-medium text-foreground">{(offer as any).contact?.district || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5">
                                        <Phone className="w-3.5 h-3.5" />Telefon
                                    </span>
                                    <span className="font-medium text-foreground">{(offer as any).contact?.phone || "-"}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

            </div>
        </div>
    );
}

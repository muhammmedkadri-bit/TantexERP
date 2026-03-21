import { getOfferById, updateOfferStatus } from "@/lib/actions/offers";
import { getPersonnel } from "@/lib/actions/categories";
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
    Send,
    CheckCircle2,
    XCircle,
    FileCheck,
    Clock,
    Ban,
    UserCircle,
    Info,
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
import { ConvertToInvoiceButton } from "@/components/offers/convert-to-invoice-button";
import { EditablePersonnel } from "@/components/offers/editable-personnel";
import { applyDiscount, calculateDocumentTotals } from "@/lib/utils/math";

export const dynamic = "force-dynamic";

interface OfferDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function OfferDetailPage({ params }: OfferDetailPageProps) {
    const { id } = await params;

    const [offer, personnelList] = await Promise.all([
        getOfferById(id),
        getPersonnel(),
    ]);

    if (!offer || "error" in offer) {
        notFound();
    }

    // --- ERP KURALI: Süresi dolan taslak teklifleri OTOMATİK İPTAL ET ---
    let isExpired =
        offer.validUntil &&
        isPast(startOfDay(new Date(offer.validUntil))) &&
        offer.status !== "ACCEPTED" &&
        offer.status !== "CONVERTED" &&
        offer.status !== "CANCELLED"; // don't re-cancel if already cancelled

    if (isExpired && offer.status === "DRAFT") {
        // Otomatik iptal trigger
        await updateOfferStatus(offer.id, "CANCELLED");
        offer.status = "CANCELLED"; // mutate for current render
        isExpired = false; // it's directly cancelled now, no longer just "expired state"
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

    const getPaymentLabel = (term: string | null | undefined, customDate?: string | Date | null) => {
        if (!term || term === "uncertain") return "Vade Belirsiz";
        if (term === "0") return "Peşin (Aynı Gün)";
        // Bug Fix: 'Özel Tarih' yazısı yerine tarihi bas
        if (term === "custom" && customDate) return formatDate(customDate);
        if (term === "custom") return "Özel Tarih";
        return `${term} Gün Vadeli`;
    };

    const statusConfig = {
        DRAFT: { color: "bg-zinc-50 text-zinc-500", icon: FileText },
        SENT: { color: "bg-orange-50 text-orange-600", icon: Send },
        ACCEPTED: { color: "bg-blue-50 text-blue-600", icon: CheckCircle2 },
        REJECTED: { color: "bg-red-50 text-red-600", icon: XCircle },
        CONVERTED: { color: "bg-emerald-50 text-emerald-600", icon: FileCheck },
        CANCELLED: { color: "bg-red-50 text-red-600", icon: Ban },
        EXPIRED: { color: "bg-red-50 text-red-500", icon: Clock },
    };

    const currentStatus = (offer.status as keyof typeof statusConfig) || "DRAFT";
    let config = statusConfig[currentStatus];

    // Overwrite for expired state (if not cancelled)
    if (isExpired) {
        config = statusConfig.EXPIRED;
    }

    const StatusIcon = config.icon;
    const currentConfigLabel = currentStatus === "DRAFT" ? "Taslak" :
                               currentStatus === "SENT" ? "Cevap Bekleyen" :
                               currentStatus === "ACCEPTED" ? "Onaylanan" :
                               currentStatus === "REJECTED" ? "Reddedilen" :
                               currentStatus === "CONVERTED" ? "Faturalanan" :
                               currentStatus === "CANCELLED" ? "İptal Edilen" : 
                               isExpired ? "Süresi Geçmiş" : "Belirsiz";

    // UX Enhancement: Sütunların dinamik olarak gizlenmesi/gösterilmesi
    const hasAnyDiscount = (offer as any).items?.some((item: any) => 
        Number(item.discount1) > 0 || Number(item.discount2) > 0 || Number(item.discount3) > 0
    ) ?? false;

    const hasAnyAdditionalTax = (offer as any).items?.some((item: any) => 
        Number(item.otv) > 0 || Number(item.oiv) > 0
    ) ?? false;

    // UI Kilidi: Durum bazlı kilit nedeni — hangi durumda neden işlem yapılamıyor
    let lockReason: string | null = null;
    if (offer.status === "CONVERTED")  lockReason = "Bu teklif faturalandırıldığı için işlem yapılamaz.";
    else if (offer.status === "CANCELLED") lockReason = "Teklif iptal edildiği için düzenleme yapılamamaktadır.";
    else if (offer.status === "REJECTED")  lockReason = "Teklif reddedildiği için üzerinde işlem yapılamamaktadır.";
    else if (isExpired)                    lockReason = "Teklifin geçerlilik süresi dolduğu için düzenleme yapılamamaktadır.";

    const totals = calculateDocumentTotals({
        items: ((offer as any).items || []).map((item: any) => ({
            quantity: Number(item.quantity) || 0,
            unitPrice: Number(item.unitPrice) || 0,
            taxRate: Number(item.taxRate) || 0,
            discount1: Number(item.discount1) || 0,
            discount1Type: (item.discount1Type as "PERCENT" | "AMOUNT") || "PERCENT",
            discount2: Number(item.discount2) || 0,
            discount2Type: (item.discount2Type as "PERCENT" | "AMOUNT") || "PERCENT",
            discount3: Number(item.discount3) || 0,
            discount3Type: (item.discount3Type as "PERCENT" | "AMOUNT") || "PERCENT",
            otv: Number(item.otv) || 0,
            otvType: (item.otvType as "PERCENT" | "AMOUNT") || "PERCENT",
            oiv: Number(item.oiv) || 0,
            oivType: (item.oivType as "PERCENT" | "AMOUNT") || "PERCENT",
        })),
        generalDiscount: Number((offer as any).generalDiscount) || 0,
        generalDiscountType: ((offer as any).generalDiscountType as "PERCENT" | "AMOUNT") || "PERCENT",
        withholdingRate: Number((offer as any).withholdingRate) || 0,
        tevkifatRate: Number((offer as any).tevkifatRate) || 0,
    });

    return (
        <div className="space-y-4">
            {/* Üst Navigasyon */}
            <div className="flex items-center justify-between">
                <DynamicBackButton />
                <div className="flex items-center gap-2">
                    {/* Kilit Nedeni Bannerı VEYA Aksiyon Butonları */}
                    {lockReason ? (
                        <div className="flex items-center text-sm font-medium text-muted-foreground bg-muted/50 px-4 py-2 rounded-md border border-border/50">
                            <Info className="w-4 h-4 mr-2 flex-shrink-0" />
                            {lockReason}
                        </div>
                    ) : (
                        <>
                            <ConvertToInvoiceButton offerId={(offer as any).id} isConverted={!!(offer as any).convertedInvoiceId} />
                            <Button variant="outline" className="h-9 px-4" asChild>
                                <Link href={`/offers/${id}/edit`}>
                                    <Edit className="h-4 w-4 mr-2 text-zinc-500" /> Düzenle
                                </Link>
                            </Button>
                        </>
                    )}
                    {/* Yazdır ve Diğer — her zaman görünür */}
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
                            {/* Editable dropdown kaldırıldı, statik rozet eklendi */}
                            <Badge variant="outline" className={`px-2.5 py-0.5 font-medium border text-xs flex items-center shrink-0 ${config.color} border-current/20`}>
                                {currentConfigLabel}
                            </Badge>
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
                            {getPaymentLabel((offer as any).paymentTerms, (offer as any).dueDate)}
                        </span>
                    </div>
                    {/* Sorumlu */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <UserCircle className="w-3 h-3 text-zinc-500" /> Sorumlu
                        </span>
                        <EditablePersonnel offerId={offer.id} currentPersonnel={(offer as any).personnel} personnelList={personnelList} />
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
                                        <TableHead className="w-[35%] text-zinc-500 font-medium h-10">Hizmet / Ürün Adı</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">Miktar</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">Birim Fiyat</TableHead>
                                        {hasAnyDiscount && (
                                            <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">İskonto</TableHead>
                                        )}
                                        {hasAnyAdditionalTax && (
                                            <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">Ek Vergi</TableHead>
                                        )}
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">KDV</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10 pr-4 tabular-nums">Toplam</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(offer as any).items && (offer as any).items.length > 0 ? (
                                        (offer as any).items.map((item: any) => {
                                            // E-Fatura standartları gereği KDV'siz net satır toplamı hesaplanıyor
                                            let netLineTotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
                                            netLineTotal = applyDiscount(netLineTotal, item.discount1, item.discount1Type);
                                            netLineTotal = applyDiscount(netLineTotal, item.discount2, item.discount2Type);
                                            netLineTotal = applyDiscount(netLineTotal, item.discount3, item.discount3Type);

                                            // Handle Discounts display
                                            let discountDisplay = "-";
                                            if (Number(item.discount1) > 0 || Number(item.discount2) > 0 || Number(item.discount3) > 0) {
                                                const parts = [];
                                                if (Number(item.discount1) > 0) parts.push(item.discount1Type === "PERCENT" ? `%${Number(item.discount1)}` : formatCurrency(item.discount1, (offer as any).currency));
                                                if (Number(item.discount2) > 0) parts.push(item.discount2Type === "PERCENT" ? `%${Number(item.discount2)}` : formatCurrency(item.discount2, (offer as any).currency));
                                                if (Number(item.discount3) > 0) parts.push(item.discount3Type === "PERCENT" ? `%${Number(item.discount3)}` : formatCurrency(item.discount3, (offer as any).currency));
                                                discountDisplay = parts.join(" + ");
                                            }

                                            // Handle Additional Taxes (OTV/OIV) display
                                            let taxDisplay = "-";
                                            const taxParts = [];
                                            if (Number(item.otv) > 0) taxParts.push(`ÖTV: ${item.otvType === "PERCENT" ? `%${Number(item.otv)}` : formatCurrency(item.otv, (offer as any).currency)}`);
                                            if (Number(item.oiv) > 0) taxParts.push(`ÖİV: ${item.oivType === "PERCENT" ? `%${Number(item.oiv)}` : formatCurrency(item.oiv, (offer as any).currency)}`);
                                            if (taxParts.length > 0) taxDisplay = taxParts.join(" | ");

                                            return (
                                                <TableRow key={item.id}>
                                                <TableCell className="font-medium py-3">
                                                    <div className="flex flex-col">
                                                        <span>{item.product?.name || item.description || "Bilinmeyen Ürün"}</span>
                                                        {item.description && item.product?.name && (
                                                            <span className="text-muted-foreground text-xs font-normal mt-0.5">{item.description}</span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3">
                                                    {Number(item.quantity) || 0} <span className="text-muted-foreground text-xs ml-0.5">{item.product?.unit || item.unit || "Adet"}</span>
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 tabular-nums">
                                                    {formatCurrency(item.unitPrice, (offer as any).currency)}
                                                </TableCell>
                                                {hasAnyDiscount && (
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 text-xs">{discountDisplay}</TableCell>
                                                )}
                                                {hasAnyAdditionalTax && (
                                                    <TableCell className="text-right font-medium text-muted-foreground whitespace-nowrap py-3 text-xs">{taxDisplay}</TableCell>
                                                )}
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3">
                                                    %{Number(item.taxRate) || 0}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 pr-4 tabular-nums">
                                                    {formatCurrency(netLineTotal, (offer as any).currency)}
                                                </TableCell>
                                            </TableRow>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={hasAnyDiscount || hasAnyAdditionalTax ? 7 : 5} className="h-24 text-center text-muted-foreground">
                                                Kalem bulunamadı.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>

                            {/* Alt Bölüm: Notlar ve Finansal Özet Yan Yana */}
                            <div className="flex flex-col md:flex-row items-end justify-between gap-6 p-6 border-t border-zinc-100">
                                
                                {/* SOL ALT: Notlar Kutusu */}
                                <div className="w-full md:w-1/2 max-w-md">
                                    {(offer as any).notes && (
                                        <div className="rounded-lg border bg-muted/30 p-4 w-full">
                                            <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3">
                                                <FileText className="w-4 h-4" />
                                                Notlar
                                            </h4>
                                            <p className="text-sm text-zinc-700 whitespace-pre-wrap leading-relaxed">
                                                {(offer as any).notes}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* SAĞ ALT: Finansal Özet Tablosu */}
                                <div className="w-full md:w-fit min-w-[320px] rounded-lg border bg-zinc-50/50 p-5">
                                    <div className="flex flex-col space-y-3 w-full">

                                        {/* 1. Ara Toplam — Her zaman görünür */}
                                        <div className="flex items-center justify-between gap-12 w-full text-sm">
                                            <span className="text-muted-foreground font-medium text-left flex-1">Ara Toplam</span>
                                            <span className="tabular-nums font-medium text-right text-foreground">
                                                {formatCurrency(totals.subTotal, (offer as any).currency)}
                                            </span>
                                        </div>

                                        {/* 2. SATIR İSKONTOLARI — Sadece > 0 ise göster */}
                                        {totals.lineDiscountTotal > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Satır İskontoları</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">
                                                    -{formatCurrency(totals.lineDiscountTotal, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}

                                        {/* 2b. ARA TOPLAM İNDİRİMİ — Sadece > 0 ise göster */}
                                        {totals.generalDiscountAmount > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {(offer as any).generalDiscountType === "PERCENT"
                                                        ? `Ara Toplam İnd. (%${Number((offer as any).generalDiscount)})`
                                                        : 'Ara Toplam İnd.'}
                                                </span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">
                                                    -{formatCurrency(totals.generalDiscountAmount, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}

                                        {/* 3. BRÜT TOPLAM (Vergi Matrahı) — İskonto varsa görünür */}
                                        {(totals.lineDiscountTotal > 0 || totals.generalDiscountAmount > 0) && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm border-t pt-2">
                                                <span className="text-muted-foreground font-bold text-left flex-1">Brüt Toplam</span>
                                                <span className="tabular-nums font-bold text-right text-foreground">
                                                    {formatCurrency(totals.netTaxBase, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}



                                        {/* ÖTV DÖKÜMÜ — her oran/tür ayrı satır */}
                                        {totals.otvDetails.map((d, i) => (
                                            <div key={`otv-${i}`} className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {d.type === "PERCENT" ? `ÖTV (%${d.rate})` : `ÖTV (₺${d.rate} sabit)`}
                                                </span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(d.amount, (offer as any).currency)}</span>
                                            </div>
                                        ))}

                                        {/* ÖİV DÖKÜMÜ */}
                                        {totals.oivDetails.map((d, i) => (
                                            <div key={`oiv-${i}`} className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {d.type === "PERCENT" ? `ÖİV (%${d.rate})` : `ÖİV (₺${d.rate} sabit)`}
                                                </span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(d.amount, (offer as any).currency)}</span>
                                            </div>
                                        ))}

                                        {/* KDV DÖKÜMÜ — her oran ayrı satır */}
                                        {totals.taxDetails.map((d, i) => (
                                            <div key={`kdv-${i}`} className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">KDV (%{d.rate})</span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(d.amount, (offer as any).currency)}</span>
                                            </div>
                                        ))}

                                        {/* Toplam KDV özet — sadece birden fazla oran varsa */}
                                        {totals.taxDetails.length > 1 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm border-t pt-1">
                                                <span className="text-muted-foreground font-semibold text-left flex-1">Toplam KDV</span>
                                                <span className="tabular-nums font-semibold text-right text-foreground">{formatCurrency(totals.taxTotal, (offer as any).currency)}</span>
                                            </div>
                                        )}

                                        {/* KDV yoksa sıfır satırı göster */}
                                        {totals.taxDetails.length === 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Toplam KDV</span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(0, (offer as any).currency)}</span>
                                            </div>
                                        )}

                                        {/* Stopaj — Sadece > 0 ise (KDV dökümünden SONRA) */}
                                        {totals.withholdingAmount > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {(offer as any).withholdingRate
                                                        ? `Stopaj (%${Number((offer as any).withholdingRate)})`
                                                        : 'Stopaj'}
                                                </span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">
                                                    -{formatCurrency(totals.withholdingAmount, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}

                                        {/* KDV Tevkifatı — Sadece > 0 ise */}
                                        {totals.tevkifatAmount > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {(offer as any).tevkifatRate
                                                        ? `KDV Tevkifatı (${Number((offer as any).tevkifatRate)}/10 oranında)`
                                                        : 'KDV Tevkifatı'}
                                                </span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">
                                                    -{formatCurrency(totals.tevkifatAmount, (offer as any).currency)}
                                                </span>
                                            </div>
                                        )}

                                        <Separator className="my-2 bg-zinc-200 w-full" />

                                        {/* 9. Genel Toplam — Her zaman görünür */}
                                        <div className="flex items-center justify-between gap-12 w-full pt-1">
                                            <span className="text-lg font-bold text-zinc-900 text-left flex-1">Genel Toplam</span>
                                            <span className="text-lg font-bold text-zinc-900 tabular-nums text-right tracking-tight">
                                                {formatCurrency(totals.grandTotal, (offer as any).currency)}
                                            </span>
                                        </div>

                                    </div>
                                </div>

                            </div>
                        </div>
                    </Card>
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
                            <div className="flex flex-col gap-3">
                                <div className="flex justify-start">
                                    <div className="p-2.5 bg-zinc-100/80 rounded-xl border border-zinc-200/50">
                                        <Building2 className="w-5 h-5 text-zinc-600" />
                                    </div>
                                </div>
                                <span className="font-semibold text-lg text-zinc-900 leading-tight">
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

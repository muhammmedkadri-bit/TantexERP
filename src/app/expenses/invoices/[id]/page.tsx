import { notFound } from "next/navigation";
import { getInvoiceById } from "@/lib/actions/invoices";

// Runtime-safe PaymentStatus — Prisma v7 named enum exports are undefined in
// Next.js page/server bundles. Use local const object matching the schema values.
const PaymentStatus = {
    PAID: "PAID",
    UNPAID: "UNPAID",
    CANCELLED: "CANCELLED",
    PARTIAL: "PARTIAL",
} as const;
type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

import { getSalesCategories, getPersonnel } from "@/lib/actions/categories";
import { format, isPast, startOfDay } from "date-fns";
import { tr } from "date-fns/locale";
import { calculateDocumentTotals, applyDiscount } from "@/lib/utils/math";
import {
    Edit, Printer, Trash2, User, FileText, Hash,
    MoreHorizontal, IdCard, Building2, MapPin, Phone,
    Calendar, Tags, UserCircle, Package, Truck,
} from "lucide-react";
import Link from "next/link";
import { DynamicBackButton } from "@/components/dynamic-back-button";
import { EditableCategory } from "@/components/invoices/editable-category";
import { EditablePersonnel } from "@/components/invoices/editable-personnel";
import { getAccounts } from "@/lib/actions/accounts";
import { PurchaseInvoiceDetailPaymentButton } from "@/components/expenses/purchase-invoice-detail-payment-button";
import { PaymentTimeline } from "@/components/invoices/payment-timeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

interface PurchaseInvoiceDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function PurchaseInvoiceDetailPage({ params }: PurchaseInvoiceDetailPageProps) {
    const { id } = await params;

    // Fetch invoice and supporting lists in parallel
    const [invoice, salesCategories, personnelList, accounts] = await Promise.all([
        getInvoiceById(id),
        getSalesCategories(),
        getPersonnel(),
        getAccounts(),
    ]);

    // 404 if not found
    if (!invoice) {
        notFound();
    }

    // URL-Hacking Security Guard: this route is exclusively for PURCHASE invoices.
    // If someone navigates here with a SALE invoice ID, return 404.
    if (invoice.type !== "PURCHASE") {
        notFound();
    }

    // Helper functions
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(amount);
    };

    const formatDate = (dateString?: string | Date | null) => {
        if (!dateString) return "-";
        return format(new Date(dateString), "dd MMMM yyyy", { locale: tr });
    };

    // Payment status display — purchase invoice context
    // PAID = Ödendi (green), UNPAID = Ödenmedi/Borç (rose), CANCELLED = İptal (zinc)
    const getStatusInfo = (status: PaymentStatus) => {
        switch (status) {
            case PaymentStatus.PAID:
                return {
                    label: "Ödendi",
                    variant: "default" as const,
                    className: "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 shadow-none border-emerald-200",
                };
            case PaymentStatus.UNPAID:
                return {
                    label: "Ödenmedi",
                    variant: "secondary" as const,
                    className: "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 shadow-none border-rose-200",
                };
            case PaymentStatus.CANCELLED:
                return {
                    label: "İptal",
                    variant: "destructive" as const,
                    className: "bg-zinc-500/10 text-zinc-600 hover:bg-zinc-500/20 shadow-none border-zinc-200",
                };
            default:
                return { label: status, variant: "outline" as const, className: "" };
        }
    };

    const statusInfo = getStatusInfo(invoice.status);

    // Overdue: past due date and not paid/cancelled
    const isOverdue =
        invoice.dueDate &&
        isPast(startOfDay(new Date(invoice.dueDate))) &&
        invoice.status !== PaymentStatus.PAID &&
        invoice.status !== PaymentStatus.CANCELLED;

    // Dinamik olarak faturasının tüm matematiksel dökümünü Math helper ile elde et
    const totals = calculateDocumentTotals({
        items: (invoice.items || []).map((item: any) => ({
            ...item,
            quantity: Number(item.quantity) || 0,
            unitPrice: Number(item.unitPrice) || 0,
            taxRate: Number(item.taxRate) || 0,
            discount1: Number(item.discount1) || 0,
            discount2: Number(item.discount2) || 0,
            discount3: Number(item.discount3) || 0,
            otv: Number(item.otv) || 0,
            oiv: Number(item.oiv) || 0,
        })),
        generalDiscount: Number(invoice.discount1) || 0,
        generalDiscountType: (invoice.discount1Type as "PERCENT" | "AMOUNT") || "PERCENT",
        withholdingRate: Number(invoice.withholdingRate) || 0,
        tevkifatRate: 0,
    });

    // UX Enhancement: Sütunların dinamik olarak gizlenmesi/gösterilmesi
    const hasAnyDiscount = invoice.items?.some((item: any) =>
        Number(item.discount1) > 0 || Number(item.discount2) > 0 || Number(item.discount3) > 0
    ) ?? false;

    const hasAnyAdditionalTax = invoice.items?.some((item: any) =>
        Number(item.otv) > 0 || Number(item.oiv) > 0
    ) ?? false;

    return (
        <div className="space-y-4">
            {/* Üst Navigasyon: Geri Butonu ve Aksiyonlar */}
            <div className="flex items-center justify-between">
                <DynamicBackButton />
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="h-9 px-4" asChild>
                        <Link href={`/expenses/invoices/${id}/edit`}>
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
                                <Trash2 className="h-4 w-4 mr-2" /> Sil
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Header / Üst Kumanda Paneli */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 xl:gap-0 bg-white border border-zinc-200 shadow-sm rounded-xl p-5 md:p-6">

                {/* 1. SOL BÖLGE: İkon, Başlık, Fatura No, Durum Rozeti */}
                <div className="flex items-center gap-4 max-w-[50%] xl:max-w-[60%]">
                    {/* Expense icon: amber instead of emerald (cost vs. revenue psychology) */}
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isOverdue ? "bg-red-50 text-red-500" : "bg-amber-50 text-amber-600"}`}>
                        <FileText className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col gap-2 min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight leading-snug text-zinc-900 whitespace-normal break-words">
                            {invoice.title || "Alış Faturası"}
                        </h1>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <Badge variant="outline" className="px-2.5 py-0.5 font-medium bg-zinc-50 text-zinc-600 border-zinc-200 flex items-center shrink-0 text-xs">
                                <Hash className="w-3 h-3 mr-1 text-zinc-400" />
                                {invoice.invoiceNumber}
                            </Badge>
                            <Badge variant={statusInfo.variant} className={`${statusInfo.className} shrink-0`}>
                                {statusInfo.label}
                            </Badge>
                        </div>
                    </div>
                </div>

                {/* 2. ORTA BÖLGE: Yatay Fatura Detayları */}
                <div className="flex items-center gap-6 md:gap-8 xl:gap-12 ml-auto self-center flex-wrap">
                    {/* Düzenleme Tarihi */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <Calendar className="w-3 h-3 text-zinc-500" /> Düzenleme Tarihi
                        </span>
                        <span className="text-sm font-medium text-zinc-800">{formatDate(invoice.date)}</span>
                    </div>
                    {/* Vade Tarihi */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <Calendar className="w-3 h-3 text-zinc-500" /> Vade Tarihi
                        </span>
                        <span className={`text-sm font-medium ${isOverdue ? "text-rose-600" : "text-zinc-800"}`}>{formatDate(invoice.dueDate)}</span>
                    </div>
                    {/* Kategori */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <Tags className="w-3 h-3 text-zinc-500" /> Kategori
                        </span>
                        <EditableCategory invoiceId={invoice.id} currentCategory={invoice.salesCategory} categories={salesCategories} />
                    </div>
                    {/* Sorumlu */}
                    <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1.5 text-[10px] text-zinc-900 font-semibold uppercase tracking-wider">
                            <UserCircle className="w-3 h-3 text-zinc-500" /> Sorumlu
                        </span>
                        <EditablePersonnel invoiceId={invoice.id} currentPersonnel={invoice.personnel} personnelList={personnelList} />
                    </div>
                </div>
            </div>

            {/* Layout Grid (Sol Ana Alan + Sağ Sidebar) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">

                {/* SOL ANA ALAN (Kalemler ve Özet) */}
                <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-6">
                    {/* Fatura Kalemleri (Line Items) */}
                    <Card className="shadow-sm border-zinc-200 overflow-hidden">
                        <CardHeader className="px-[6px] pb-3 border-b border-zinc-100 bg-zinc-50/50">
                            <CardTitle className="text-base font-semibold text-zinc-800">
                                <div className="flex items-center gap-2 pl-4">
                                    <Package className="w-5 h-5 text-muted-foreground" />
                                    Alış Kalemleri
                                </div>
                            </CardTitle>
                        </CardHeader>
                        <div className="px-[6px]">
                            <Table>
                                <TableHeader className="bg-transparent">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[28%] text-zinc-500 font-medium h-10">Hizmet / Ürün Adı</TableHead>
                                        <TableHead className="text-left text-zinc-500 font-medium whitespace-nowrap h-10">Depo</TableHead>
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
                                    {invoice.items && invoice.items.length > 0 ? (
                                        invoice.items.map((item: any) => {
                                            // E-Fatura standartları gereği KDV'siz net satır toplamı hesaplanıyor
                                            let netLineTotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
                                            netLineTotal = applyDiscount(netLineTotal, item.discount1, item.discount1Type);
                                            netLineTotal = applyDiscount(netLineTotal, item.discount2, item.discount2Type);
                                            netLineTotal = applyDiscount(netLineTotal, item.discount3, item.discount3Type);

                                            // Handle Discounts display
                                            let discountDisplay = "-";
                                            if (Number(item.discount1) > 0 || Number(item.discount2) > 0 || Number(item.discount3) > 0) {
                                                const parts = [];
                                                if (Number(item.discount1) > 0) parts.push(item.discount1Type === "PERCENT" ? `%${Number(item.discount1)}` : formatCurrency(Number(item.discount1)));
                                                if (Number(item.discount2) > 0) parts.push(item.discount2Type === "PERCENT" ? `%${Number(item.discount2)}` : formatCurrency(Number(item.discount2)));
                                                if (Number(item.discount3) > 0) parts.push(item.discount3Type === "PERCENT" ? `%${Number(item.discount3)}` : formatCurrency(Number(item.discount3)));
                                                discountDisplay = parts.join(" + ");
                                            }
                                            // Handle Additional Taxes (OTV/OIV) display
                                            let taxDisplay = "-";
                                            const taxParts = [];
                                            if (Number(item.otv) > 0) taxParts.push(`ÖTV: ${item.otvType === "PERCENT" ? `%${Number(item.otv)}` : formatCurrency(Number(item.otv))}`);
                                            if (Number(item.oiv) > 0) taxParts.push(`ÖİV: ${item.oivType === "PERCENT" ? `%${Number(item.oiv)}` : formatCurrency(Number(item.oiv))}`);
                                            if (taxParts.length > 0) taxDisplay = taxParts.join(" | ");

                                            return (
                                                <TableRow key={item.id}>
                                                    <TableCell className="font-medium py-3 text-left">
                                                        <div className="flex flex-col">
                                                            <span>{item.product?.name || item.description || "Bilinmeyen Ürün"}</span>
                                                            {item.description && item.product?.name && (
                                                                <span className="text-muted-foreground text-xs font-normal mt-0.5">{item.description}</span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-medium text-muted-foreground whitespace-nowrap py-3 text-left">
                                                        {item.warehouse?.name || "-"}
                                                    </TableCell>
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3">
                                                        {Number(item.quantity) || 0} <span className="text-muted-foreground text-xs ml-0.5">{item.product?.unit || item.unit || "Adet"}</span>
                                                    </TableCell>
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 tabular-nums">{formatCurrency(Number(item.unitPrice) || 0)}</TableCell>
                                                    {hasAnyDiscount && (
                                                        <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 text-xs">{discountDisplay}</TableCell>
                                                    )}
                                                    {hasAnyAdditionalTax && (
                                                        <TableCell className="text-right font-medium text-muted-foreground whitespace-nowrap py-3 text-xs">{taxDisplay}</TableCell>
                                                    )}
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3">%{Number(item.taxRate) || 0}</TableCell>
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 pr-4 tabular-nums">{formatCurrency(netLineTotal)}</TableCell>
                                                </TableRow>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={6 + (hasAnyDiscount ? 1 : 0) + (hasAnyAdditionalTax ? 1 : 0)} className="h-24 text-center text-muted-foreground">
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
                                    {invoice.notes && (
                                        <div className="rounded-lg border bg-muted/30 p-4 w-full">
                                            <h4 className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3">
                                                <FileText className="w-4 h-4" />
                                                Notlar
                                            </h4>
                                            <p className="text-sm text-zinc-700 whitespace-pre-wrap leading-relaxed">
                                                {invoice.notes}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* SAĞ ALT: Finansal Özet Tablosu */}
                                <div className="w-full md:w-fit min-w-[320px] rounded-lg border bg-zinc-50/50 p-5">
                                    <div className="flex flex-col space-y-3 w-full">

                                        {/* 1. ARA TOPLAM (Ham) */}
                                        <div className="flex items-center justify-between gap-12 w-full text-sm">
                                            <span className="text-muted-foreground font-medium text-left flex-1">Ara Toplam</span>
                                            <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(totals.rawSubTotal)}</span>
                                        </div>

                                        {/* 2. SATIR İSKONTOLARI — sadece > 0 ise */}
                                        {totals.lineDiscountTotal > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Satır İskontoları</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">-{formatCurrency(totals.lineDiscountTotal)}</span>
                                            </div>
                                        )}

                                        {/* 3. ARA TOPLAM İSKONTOSU — sadece > 0 ise */}
                                        {totals.generalDiscountAmount > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {(invoice as any).generalDiscountType === "PERCENT"
                                                        ? `Ara Toplam İnd. (%${Number((invoice as any).generalDiscount)})`
                                                        : "Ara Toplam İnd."}
                                                </span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">-{formatCurrency(totals.generalDiscountAmount)}</span>
                                            </div>
                                        )}

                                        {/* 4. BRÜT TOPLAM — sadece iskonto varsa göster */}
                                        {(totals.lineDiscountTotal > 0 || totals.generalDiscountAmount > 0) && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm border-t pt-1">
                                                <span className="text-muted-foreground font-bold text-left flex-1">Brüt Toplam</span>
                                                <span className="tabular-nums font-bold text-right text-foreground">{formatCurrency(totals.netTaxBase)}</span>
                                            </div>
                                        )}

                                        {/* ÖTV DÖKÜMÜ — her oran/tür ayrı satır */}
                                        {totals.otvDetails.map((d, i) => (
                                            <div key={`otv-${i}`} className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {d.type === "PERCENT" ? `ÖTV (%${d.rate})` : `ÖTV (₺${d.rate} sabit)`}
                                                </span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(d.amount)}</span>
                                            </div>
                                        ))}

                                        {/* ÖİV DÖKÜMÜ */}
                                        {totals.oivDetails.map((d, i) => (
                                            <div key={`oiv-${i}`} className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">
                                                    {d.type === "PERCENT" ? `ÖİV (%${d.rate})` : `ÖİV (₺${d.rate} sabit)`}
                                                </span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(d.amount)}</span>
                                            </div>
                                        ))}

                                        {/* KDV DÖKÜMÜ — her oran ayrı satır */}
                                        {totals.taxDetails.map((d, i) => (
                                            <div key={`kdv-${i}`} className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">KDV (%{d.rate})</span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(d.amount)}</span>
                                            </div>
                                        ))}

                                        {/* Toplam KDV özet — sadece birden fazla oran varsa */}
                                        {totals.taxDetails.length > 1 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm border-t pt-1">
                                                <span className="text-muted-foreground font-semibold text-left flex-1">Toplam KDV</span>
                                                <span className="tabular-nums font-semibold text-right text-foreground">{formatCurrency(totals.taxTotal)}</span>
                                            </div>
                                        )}

                                        {/* KDV yoksa sıfır satırı */}
                                        {totals.taxDetails.length === 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Toplam KDV</span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(0)}</span>
                                            </div>
                                        )}

                                        {totals.withholdingAmount > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Stopaj / Tevkifat</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">-{formatCurrency(totals.withholdingAmount)}</span>
                                            </div>
                                        )}

                                        <Separator className="my-2 bg-zinc-200 w-full" />

                                        {/* Genel Toplam — amber accent for expense psychology */}
                                        <div className="flex items-center justify-between gap-12 w-full pt-1">
                                            <span className="text-lg font-bold text-zinc-900 text-left flex-1">Genel Toplam</span>
                                            <span className="text-lg font-bold text-amber-700 tabular-nums text-right tracking-tight">
                                                {formatCurrency(totals.grandTotal)}
                                            </span>
                                        </div>

                                    </div>
                                </div>
                            </div>

                        </div>
                    </Card>
                </div>

                {/* SAĞ KENAR ÇUBUĞU */}
                <div className="lg:col-span-1 flex flex-col gap-6">

                    {/* Tedarikçi Kartı */}
                    <Card className="shadow-sm border-zinc-200">
                        <CardHeader className="pb-3 border-b border-zinc-100 bg-zinc-50/50 flex flex-row items-center justify-between space-y-0">
                            <CardTitle className="text-zinc-600 text-base font-semibold flex items-center mt-0">
                                <Truck className="h-4 w-4 mr-2" />
                                Tedarikçi Bilgileri
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4">
                            <div className="flex flex-col gap-3">
                                <div className="flex justify-start">
                                    <div className="p-2.5 bg-zinc-100/80 rounded-xl border border-zinc-200/50">
                                        <Building2 className="w-5 h-5 text-zinc-600" />
                                    </div>
                                </div>
                                <span className="font-semibold text-lg text-zinc-900 leading-tight">{invoice.contact?.name || "-"}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm mt-4">
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5"><IdCard className="w-3.5 h-3.5" />VKN/TCKN</span>
                                    <span className="font-medium text-foreground">{invoice.contact?.taxId || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" />Vergi Dairesi</span>
                                    <span className="font-medium text-foreground">{invoice.contact?.taxOffice || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />İl</span>
                                    <span className="font-medium text-foreground">{invoice.contact?.city || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />İlçe</span>
                                    <span className="font-medium text-foreground">{invoice.contact?.district || "-"}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-muted-foreground text-xs flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />Telefon</span>
                                    <span className="font-medium text-foreground">{invoice.contact?.phone || "-"}</span>
                                </div>
                            </div>
                            
                            <div className="pt-2">
                                <PurchaseInvoiceDetailPaymentButton invoice={invoice} accounts={accounts} />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ödeme Detayları Kartı */}
                    <Card className="shadow-sm border-zinc-200">
                        <CardHeader className="pb-3 border-b border-zinc-100 bg-zinc-50/50">
                            <CardTitle className="text-zinc-600 text-base font-semibold flex items-center">
                                <User className="h-4 w-4 mr-2" />
                                Ödeme Detayları
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-3">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Ödeme Durumu</span>
                                <Badge variant={statusInfo.variant} className={statusInfo.className}>
                                    {statusInfo.label}
                                </Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Genel Toplam</span>
                                <span className="font-semibold tabular-nums text-amber-700">{formatCurrency(Number(invoice.grandTotal) || 0)}</span>
                            </div>
                            <Separator className="bg-zinc-100" />
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Ödenen</span>
                                <span className="font-semibold tabular-nums text-emerald-600">{formatCurrency(Number(invoice.paidAmount) || 0)}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground font-medium">Kalan Borç</span>
                                <span className={`font-bold tabular-nums ${Number(invoice.remainingBalance) > 0 ? "text-rose-600" : "text-zinc-400"}`}>
                                    {formatCurrency(Number(invoice.remainingBalance) || 0)}
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <PaymentTimeline 
                        grandTotal={invoice.grandTotal} 
                        financialMovements={invoice.financialMovements || []} 
                        type="PURCHASE" 
                    />

                </div>

            </div>
        </div>
    );
}

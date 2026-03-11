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
import { Edit, Printer, Trash2, User, FileText, Hash, MoreHorizontal, IdCard, Building2, MapPin, Phone, Calendar, Tags, UserCircle, Package } from "lucide-react";
import Link from "next/link";
import { DynamicBackButton } from "@/components/dynamic-back-button";
import { EditableCategory } from "@/components/invoices/editable-category";
import { EditablePersonnel } from "@/components/invoices/editable-personnel";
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

interface InvoiceDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({ params }: InvoiceDetailPageProps) {
    const { id } = await params;

    // Fetch invoice and supporting lists in parallel
    const [invoice, salesCategories, personnelList] = await Promise.all([
        getInvoiceById(id),
        getSalesCategories(),
        getPersonnel(),
    ]);

    if (!invoice) {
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

    // Status translation and color
    // Status translation and color
    const getStatusInfo = (status: PaymentStatus) => {
        switch (status) {
            case PaymentStatus.PAID:
                return { label: "Tahsil Edildi", variant: "default" as const, className: "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 shadow-none border-emerald-200" };
            case PaymentStatus.UNPAID:
                return { label: "Ödenmedi", variant: "secondary" as const, className: "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 shadow-none border-rose-200" };
            case PaymentStatus.CANCELLED:
                return { label: "İptal", variant: "destructive" as const, className: "bg-zinc-500/10 text-zinc-600 hover:bg-zinc-500/20 shadow-none border-zinc-200" };
            default:
                return { label: status, variant: "outline" as const, className: "" };
        }
    };

    const statusInfo = getStatusInfo(invoice.status);

    // Check if overdue
    const isOverdue =
        invoice.dueDate &&
        isPast(startOfDay(new Date(invoice.dueDate))) &&
        invoice.status !== PaymentStatus.PAID &&
        invoice.status !== PaymentStatus.CANCELLED;

    // Calculate dynamic OTV and OIV totals since they aren't explicitly saved as fields on the Invoice model
    let totalOtv = 0;
    let totalOiv = 0;
    if (invoice.items) {
        invoice.items.forEach((item: any) => {
            const qty = Number(item.quantity) || 0;
            const price = Number(item.unitPrice) || 0;
            let amountAfterDiscounts = qty * price;
            
            if (item.discount1 > 0) amountAfterDiscounts -= item.discount1Type === "PERCENT" ? (amountAfterDiscounts * item.discount1 / 100) : item.discount1;
            if (item.discount2 > 0) amountAfterDiscounts -= item.discount2Type === "PERCENT" ? (amountAfterDiscounts * item.discount2 / 100) : item.discount2;
            if (item.discount3 > 0) amountAfterDiscounts -= item.discount3Type === "PERCENT" ? (amountAfterDiscounts * item.discount3 / 100) : item.discount3;

            if (item.otv > 0) {
                totalOtv += item.otvType === "PERCENT" ? (amountAfterDiscounts * item.otv / 100) : item.otv;
            }
            if (item.oiv > 0) {
                totalOiv += item.oivType === "PERCENT" ? (amountAfterDiscounts * item.oiv / 100) : item.oiv;
            }
        });
    }

    return (
        <div className="space-y-4">
            {/* Üst Navigasyon: Geri Butonu ve Aksiyonlar */}
            <div className="flex items-center justify-between">
                <DynamicBackButton />
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="h-9 px-4" asChild>
                        <Link href={`/invoices/${id}/edit`}>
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
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isOverdue ? "bg-red-50 text-red-500" : "bg-emerald-50 text-emerald-600"}`}>
                        <FileText className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col gap-2 min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight leading-snug text-zinc-900 whitespace-normal break-words">
                            {invoice.title || "Satış Faturası"}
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
                                    Fatura Kalemleri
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
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">İskonto</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">Ek Vergi</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10">KDV</TableHead>
                                        <TableHead className="text-right text-zinc-500 font-medium whitespace-nowrap h-10 pr-4 tabular-nums">Toplam</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {invoice.items && invoice.items.length > 0 ? (
                                        invoice.items.map((item: any) => {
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
                                                            {item.description && (
                                                                <span className="text-xs text-muted-foreground mt-1 block">{item.description}</span>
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
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 text-xs">{discountDisplay}</TableCell>
                                                    <TableCell className="text-right font-medium text-muted-foreground whitespace-nowrap py-3 text-xs">{taxDisplay}</TableCell>
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3">%{Number(item.taxRate) || 0}</TableCell>
                                                    <TableCell className="text-right font-medium text-foreground whitespace-nowrap py-3 pr-4 tabular-nums">{formatCurrency(Number(item.totalAmount) || 0)}</TableCell>
                                                </TableRow>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                                                Kalem bulunamadı.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                            {/* Finansal Özet - inside the card, below the table */}
                            <div className="px-0 pt-2 pb-6 flex flex-col items-end w-full">
                                <div className="mt-4 pl-6 py-5 pr-4 rounded-lg border bg-zinc-50/50 w-fit min-w-[280px]">
                                    <div className="flex flex-col space-y-3 w-full">

                                        <div className="flex items-center justify-between gap-12 w-full text-sm">
                                            <span className="text-muted-foreground font-medium text-left flex-1">Ara Toplam</span>
                                            <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(Number(invoice.subTotal) || 0)}</span>
                                        </div>

                                        {(Number(invoice.discountTotal) > 0) && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">İskontolar</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">-{formatCurrency(Number(invoice.discountTotal))}</span>
                                            </div>
                                        )}

                                        {totalOtv > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">ÖTV</span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(totalOtv)}</span>
                                            </div>
                                        )}
                                        
                                        {totalOiv > 0 && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">ÖİV</span>
                                                <span className="tabular-nums font-medium text-right text-foreground">{formatCurrency(totalOiv)}</span>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between gap-12 w-full text-sm">
                                            <span className="text-muted-foreground font-medium text-left flex-1">Toplam KDV</span>
                                            <span className="text-muted-foreground tabular-nums font-medium text-right">{formatCurrency(Number(invoice.taxTotal) || 0)}</span>
                                        </div>

                                        {(Number(invoice.withholdingAmount) > 0) && (
                                            <div className="flex items-center justify-between gap-12 w-full text-sm">
                                                <span className="text-muted-foreground font-medium text-left flex-1">Stopaj Kesintisi</span>
                                                <span className="text-rose-600 tabular-nums font-medium text-right">-{formatCurrency(Number(invoice.withholdingAmount))}</span>
                                            </div>
                                        )}

                                        <Separator className="my-2 bg-zinc-100 w-full" />

                                        <div className="flex items-center justify-between gap-12 w-full pt-1">
                                            <span className="text-lg font-bold text-zinc-900 text-left flex-1">Genel Toplam</span>
                                            <span className="text-lg font-bold text-zinc-900 tabular-nums text-right tracking-tight">
                                                {formatCurrency(Number(invoice.grandTotal) || 0)}
                                            </span>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* SAĞ KENAR ÇUBUĞU (Sadece Müşteri Kartı) */}
                <div className="lg:col-span-1 flex flex-col gap-6">
                    {/* Müşteri Kartı */}
                    <Card className="shadow-sm border-zinc-200">
                        <CardHeader className="pb-3 border-b border-zinc-100 bg-zinc-50/50">
                            <CardTitle className="text-zinc-600 text-base font-semibold flex items-center">
                                <User className="h-4 w-4 mr-2" />
                                Müşteri Bilgileri
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4">
                            <div className="flex flex-col gap-1">
                                <span className="font-semibold text-lg text-zinc-900">{invoice.contact?.name || "-"}</span>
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
                        </CardContent>
                    </Card>

                </div>

            </div>
        </div>
    );
}

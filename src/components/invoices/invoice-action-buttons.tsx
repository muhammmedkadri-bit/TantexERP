"use client";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Printer, Share2, MessageCircle, Mail, Wallet } from "lucide-react";
import { PDFDownloadButton } from "@/components/pdf/pdf-download-button";

interface InvoiceActionButtonsProps {
    invoice: any;
    settings: any;
}

export function InvoiceActionButtons({ invoice, settings }: InvoiceActionButtonsProps) {
    const formatCurrency = (value: any, currency: string = "TRY") => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: currency,
        }).format(Number(value));
    };

    const handleWhatsAppShare = () => {
        // 1. Müşteri Telefonunu Bul
        const phone = invoice.contact?.phone || "";

        // 2. Mesaj Taslağı Oluştur
        const companyName = settings?.companyName || "Şirketimiz";
        const message = `Sayın ${invoice.contact?.name || "Müşterimiz"},

${invoice.invoiceNumber} numaralı, ${formatCurrency(invoice.grandTotal, invoice.currency)} tutarındaki faturanız hazırdır. Detaylı faturayı ekte iletiyorum.

Saygılarımızla,
${companyName}`;

        // 3. URL Encode ve Yönlendirme
        const encodedMessage = encodeURIComponent(message);

        // Eğer telefon varsa direkt numaraya, yoksa genel WhatsApp ekranına yönlendir
        const whatsappUrl = phone
            ? `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodedMessage}`
            : `https://wa.me/?text=${encodedMessage}`;

        // Yeni sekmede aç
        window.open(whatsappUrl, "_blank");
    };

    const handleAddPayment = () => {
        console.log("Tahsilat Modal Aç");
    };

    return (
        <div className="flex items-center gap-2">
            {/* Paylaş Dropdown */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                        <Share2 className="size-4 mr-2" />
                        Paylaş
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={handleWhatsAppShare} className="cursor-pointer">
                        <MessageCircle className="size-4 mr-2" />
                        WhatsApp ile Gönder
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled className="cursor-not-allowed opacity-50">
                        <Mail className="size-4 mr-2" />
                        <span>E-Posta Gönder</span>
                        <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0.5">
                            Yakında
                        </Badge>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Yazdır Butonu */}
            <PDFDownloadButton
                documentType="invoice"
                data={invoice}
                settings={settings}
                fileName={`Fatura-${invoice.invoiceNumber}.pdf`}
                buttonText="Yazdır"
                icon={Printer}
            />

            {/* Tahsilat Ekle Butonu */}
            <Button
                onClick={handleAddPayment}
                className="bg-green-600 hover:bg-green-700 text-white shadow-sm"
                size="sm"
            >
                <Wallet className="size-4 mr-2" />
                Tahsilat Ekle
            </Button>
        </div>
    );
}

"use client";

import { pdf } from "@react-pdf/renderer";
import { Button } from "@/components/ui/button";
import { Download, LucideIcon } from "lucide-react";
import { InvoicePDF } from "./invoice-pdf";
import { OfferPDF } from "./offer-pdf";
import { useEffect, useState } from "react";

interface PDFDownloadButtonProps {
    documentType: "invoice" | "offer";
    data: any;
    settings: any;
    fileName: string;
    buttonText?: string;
    icon?: LucideIcon;
}

export function PDFDownloadButton({ documentType, data, settings, fileName, buttonText = "PDF İndir", icon: Icon = Download }: PDFDownloadButtonProps) {
    const [isClient, setIsClient] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const handleOpenPDF = async () => {
        setIsGenerating(true);
        try {
            // Select the appropriate PDF component
            const DocumentComponent = documentType === "invoice"
                ? <InvoicePDF invoice={data} settings={settings} />
                : <OfferPDF offer={data} settings={settings} />;

            // Generate PDF blob
            const blob = await pdf(DocumentComponent).toBlob();

            // Create blob URL
            const pdfUrl = URL.createObjectURL(blob);

            // Open in new tab
            window.open(pdfUrl, '_blank');

            // Clean up blob URL after a short delay
            setTimeout(() => URL.revokeObjectURL(pdfUrl), 1000);
        } catch (error) {
            console.error("PDF generation error:", error);
        } finally {
            setIsGenerating(false);
        }
    };

    if (!isClient) {
        return (
            <Button variant="outline" disabled className="gap-2">
                <Icon className="size-4" />
                {buttonText}
            </Button>
        );
    }

    return (
        <Button
            variant="outline"
            disabled={isGenerating}
            className="gap-2"
            onClick={handleOpenPDF}
        >
            <Icon className="size-4" />
            {isGenerating ? "Hazırlanıyor..." : buttonText}
        </Button>
    );
}

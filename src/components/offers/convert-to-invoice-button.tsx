"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";

interface ConvertToInvoiceButtonProps {
    offerId: string;
    isConverted: boolean;
}

export function ConvertToInvoiceButton({ offerId, isConverted }: ConvertToInvoiceButtonProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleConvert = () => {
        setLoading(true);
        router.push(`/invoices/new?fromOfferId=${offerId}`);
    };

    if (isConverted) {
        return (
            <Button
                variant="outline"
                className="h-9 px-4 bg-zinc-50 text-zinc-500 border-zinc-200 cursor-not-allowed"
                disabled
                title="Bu teklif zaten faturaya dönüştürülmüş"
            >
                <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-500" /> Fatura Oluşturuldu
            </Button>
        );
    }

    return (
        <Button
            className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm font-medium"
            onClick={handleConvert}
            disabled={loading}
        >
            {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
                <ArrowRightLeft className="h-4 w-4 mr-2" />
            )}
            {loading ? "Yönlendiriliyor..." : "Faturaya Dönüştür"}
        </Button>
    );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { convertOfferToInvoice } from "@/lib/actions/offers";

interface ConvertToInvoiceButtonProps {
    offerId: string;
    isConverted: boolean;
}

export function ConvertToInvoiceButton({ offerId, isConverted }: ConvertToInvoiceButtonProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleConvert = () => {
        startTransition(async () => {
            const result = await convertOfferToInvoice(offerId);

            if (result.success && result.invoiceId) {
                toast.success("Teklif başarıyla faturaya dönüştürüldü!");
                router.push(`/invoices/${result.invoiceId}`);
            } else {
                toast.error(result.error || "Dönüştürme işlemi başarısız oldu.");
            }
        });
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
            disabled={isPending}
        >
            {isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
                <ArrowRightLeft className="h-4 w-4 mr-2" />
            )}
            {isPending ? "Dönüştürülüyor..." : "Faturaya Dönüştür"}
        </Button>
    );
}

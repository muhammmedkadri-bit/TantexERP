"use client";

import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { convertOfferToInvoice } from "@/lib/actions/offers";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface ConvertOfferButtonProps {
    offerId: string;
    offerNumber: string;
    variant?: "default" | "outline" | "secondary" | "ghost" | "link" | "destructive";
    className?: string;
}

export function ConvertOfferButton({
    offerId,
    offerNumber,
    variant = "default",
    className = ""
}: ConvertOfferButtonProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleConvert = () => {
        setLoading(true);
        router.push(`/invoices/new?fromOfferId=${offerId}`);
        // No need to set loading false as we are navigating away
    };

    return (
        <Button
            onClick={handleConvert}
            disabled={loading}
            variant={variant}
            className={`gap-2 ${className}`}
        >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Dönüştürülüyor..." : "Faturaya Dönüştür"}
        </Button>
    );
}

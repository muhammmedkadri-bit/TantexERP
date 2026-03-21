"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPaymentThreshold } from "@/lib/utils/payment-utils";
import { OdemeModal, type OdemeInvoice } from "@/components/expenses/odeme-modal";

interface PurchaseInvoiceDetailPaymentButtonProps {
    invoice: any;
    accounts: any[];
}

export function PurchaseInvoiceDetailPaymentButton({ invoice, accounts }: PurchaseInvoiceDetailPaymentButtonProps) {
    const [isOpen, setIsOpen] = useState(false);
    const router = useRouter();

    const isPaymentDisabled = (() => {
        if (invoice.status === "PAID") return true;
        const remaining = invoice.remainingBalance ?? (Number(invoice.grandTotal) - (invoice.paidAmount ?? 0));
        const threshold = getPaymentThreshold(invoice.currency);
        return remaining <= threshold;
    })();

    const handleSuccess = () => {
        setIsOpen(false);
        router.refresh(); // Refresh page data after successful payment
    };

    const odemeInvoice: OdemeInvoice = {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        title: invoice.title,
        grandTotal: invoice.grandTotal,
        paidAmount: invoice.paidAmount,
        remainingBalance: invoice.remainingBalance,
        contact: invoice.contact,
    };

    return (
        <>
            <div
                title={isPaymentDisabled ? "Bu fatura zaten ödenmiş." : undefined}
                className={cn(isPaymentDisabled && "cursor-not-allowed")}
            >
                <Button
                    variant="outline"
                    className={cn(
                        "w-full h-11 gap-2.5 font-semibold text-[13px] tracking-wide transition-all duration-300",
                        isPaymentDisabled
                            ? "bg-zinc-50 text-zinc-400 border-zinc-200"
                            : "bg-rose-600 hover:bg-rose-700 text-white border-transparent shadow-[0_2px_10px_-3px_rgba(225,29,72,0.4)] hover:shadow-[0_4px_14px_-4px_rgba(225,29,72,0.5)] active:scale-[0.98]"
                    )}
                    onClick={() => setIsOpen(true)}
                    disabled={isPaymentDisabled}
                >
                    <CreditCard className="w-4 h-4" />
                    Ödeme Ekle
                </Button>
            </div>

            <OdemeModal
                open={isOpen}
                onClose={() => setIsOpen(false)}
                invoice={odemeInvoice}
                accounts={accounts}
                onSuccess={handleSuccess}
            />
        </>
    );
}

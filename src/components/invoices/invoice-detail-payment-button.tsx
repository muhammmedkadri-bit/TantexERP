"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { HandCoins } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPaymentThreshold } from "@/lib/utils/payment-utils";
import { TahsilatModal, type TahsilatInvoice } from "@/components/invoices/tahsilat-modal";

interface InvoiceDetailPaymentButtonProps {
    invoice: any;
    accounts: any[];
}

export function InvoiceDetailPaymentButton({ invoice, accounts }: InvoiceDetailPaymentButtonProps) {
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

    const tahsilatInvoice: TahsilatInvoice = {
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
                            : "bg-emerald-600 hover:bg-emerald-700 text-white border-transparent shadow-[0_2px_10px_-3px_rgba(16,185,129,0.4)] hover:shadow-[0_4px_14px_-4px_rgba(16,185,129,0.5)] active:scale-[0.98]"
                    )}
                    onClick={() => setIsOpen(true)}
                    disabled={isPaymentDisabled}
                >
                    <HandCoins className="w-4 h-4" />
                    Tahsilat Ekle
                </Button>
            </div>

            <TahsilatModal
                open={isOpen}
                onClose={() => setIsOpen(false)}
                invoice={tahsilatInvoice}
                accounts={accounts}
                onSuccess={handleSuccess}
            />
        </>
    );
}

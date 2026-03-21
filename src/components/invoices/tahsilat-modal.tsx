"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, CheckCircle2, Coins, AlertCircle, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { addPayment } from "@/lib/actions/payments";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface TahsilatInvoice {
    id: string;
    invoiceNumber: string;
    title?: string | null;
    grandTotal: any;
    paidAmount?: number;
    remainingBalance?: number;
    contact: { name: string };
}

interface Account {
    id: string;
    name: string;
    type: string;
}

interface TahsilatModalProps {
    open: boolean;
    onClose: () => void;
    invoice: TahsilatInvoice | null;
    accounts: Account[];
    onSuccess: () => void;
}

type PaymentType = "FULL" | "PARTIAL";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount) + " ₺";
}

// ─── Component ─────────────────────────────────────────────────────────────────

export function TahsilatModal({ open, onClose, invoice, accounts, onSuccess }: TahsilatModalProps) {
    const [paymentType, setPaymentType] = useState<PaymentType | null>(null);
    const [amount, setAmount] = useState("");
    const [accountId, setAccountId] = useState("");
    const [description, setDescription] = useState("");
    const [date, setDate] = useState<Date>(new Date());
    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    const grandTotal = invoice ? Number(invoice.grandTotal) : 0;
    const alreadyPaid = invoice?.paidAmount ?? 0;
    const remaining = invoice?.remainingBalance ?? (grandTotal - alreadyPaid);

    const parsedAmount = Number(amount) || 0;
    const afterPayment = remaining - parsedAmount;
    const isOverLimit = parsedAmount > remaining + 0.01;
    const isAmountValid = parsedAmount > 0 && !isOverLimit;

    const canSave =
        paymentType !== null &&
        accountId !== "" &&
        !isPending &&
        !isOverLimit &&
        (paymentType === "FULL" || isAmountValid);

    function resetForm() {
        setPaymentType(null);
        setAmount("");
        setAccountId("");
        setDescription("");
        setDate(new Date());
        setError(null);
    }

    function handleClose() {
        resetForm();
        onClose();
    }

    function handleSave() {
        if (!invoice || !canSave) return;
        setError(null);

        const payAmount = paymentType === "FULL" ? remaining : parsedAmount;

        startTransition(async () => {
            const result = await addPayment({
                invoiceId: invoice.id,
                amount: payAmount,
                accountId,
                date,
                description: description.trim() || undefined,
            });

            if (result && (result as any).error) {
                setError(typeof (result as any).error === "string"
                    ? (result as any).error
                    : "Tahsilat kaydedilirken bir hata oluştu.");
                return;
            }

            toast.success(
                paymentType === "FULL"
                    ? `${invoice.contact.name} faturası tahsil edildi.`
                    : `${formatCurrency(payAmount)} kısmi tahsilat kaydedildi.`
            );
            resetForm();
            onSuccess();
            onClose();
        });
    }

    if (!invoice) return null;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[500px] gap-0 p-0 overflow-hidden">
                {/* Header */}
                <DialogHeader className="px-6 pt-6 pb-4 border-b bg-muted/30">
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <Wallet className="w-4 h-4 text-emerald-600" />
                        Tahsilat Ekle
                    </DialogTitle>

                    {/* Invoice summary — read-only */}
                    <div className="mt-3 rounded-lg border bg-background/70 px-4 py-3 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="text-xs text-muted-foreground">Müşteri</p>
                                <p className="text-sm font-semibold text-foreground">{invoice.contact.name}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-muted-foreground">Fatura</p>
                                <p className="text-sm font-medium text-foreground">{invoice.title || invoice.invoiceNumber}</p>
                            </div>
                        </div>
                        <div className="border-t pt-1.5 flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Fatura Tutarı</span>
                            <span className="text-sm font-bold text-foreground">{formatCurrency(grandTotal)}</span>
                        </div>
                        {alreadyPaid > 0 && (
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">Önceki Tahsilat</span>
                                <span className="text-sm text-emerald-600 font-medium">− {formatCurrency(alreadyPaid)}</span>
                            </div>
                        )}
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground font-medium">Kalan Bakiye</span>
                            <span className="text-sm font-bold text-orange-600">{formatCurrency(remaining)}</span>
                        </div>
                    </div>
                </DialogHeader>

                {/* Body */}
                <div className="px-6 py-5 space-y-5">
                    {/* Payment type toggle */}
                    <div className="space-y-2">
                        <Label className="text-sm">Tahsilat Tipi <span className="text-destructive">*</span></Label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setPaymentType("FULL")}
                                className={cn(
                                    "flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-3 text-center transition-all duration-150",
                                    paymentType === "FULL"
                                        ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                                        : "border-border hover:border-emerald-300 hover:bg-emerald-50/40"
                                )}
                            >
                                <CheckCircle2 className={cn("w-5 h-5", paymentType === "FULL" ? "text-emerald-600" : "text-muted-foreground")} />
                                <span className={cn("text-sm font-semibold", paymentType === "FULL" ? "text-emerald-700" : "text-foreground")}>
                                    Tamamı Tahsil Edildi
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {formatCurrency(remaining)}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentType("PARTIAL")}
                                className={cn(
                                    "flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-3 text-center transition-all duration-150",
                                    paymentType === "PARTIAL"
                                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                                        : "border-border hover:border-blue-300 hover:bg-blue-50/40"
                                )}
                            >
                                <Coins className={cn("w-5 h-5", paymentType === "PARTIAL" ? "text-blue-600" : "text-muted-foreground")} />
                                <span className={cn("text-sm font-semibold", paymentType === "PARTIAL" ? "text-blue-700" : "text-foreground")}>
                                    Kısmi Tahsilat
                                </span>
                                <span className="text-xs text-muted-foreground">Miktar belirleyin</span>
                            </button>
                        </div>
                    </div>

                    {/* Conditional fields */}
                    {paymentType !== null && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className={cn("grid gap-4", paymentType === "PARTIAL" ? "grid-cols-2" : "grid-cols-1")}>
                                {/* Partial amount */}
                                {paymentType === "PARTIAL" && (
                                    <div className="space-y-1.5">
                                        <Label>Tahsilat Miktarı <span className="text-destructive">*</span></Label>
                                        <div className="relative">
                                            <Input
                                                type="number"
                                                min={0.01}
                                                max={remaining}
                                                step="0.01"
                                                placeholder="0.00"
                                                value={amount}
                                                onChange={e => setAmount(e.target.value)}
                                                className={cn("h-10 pr-6", isOverLimit && "border-destructive focus-visible:ring-destructive")}
                                            />
                                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">₺</span>
                                        </div>
                                        {isOverLimit && (
                                            <p className="text-xs text-destructive flex items-center gap-1">
                                                <AlertCircle className="w-3 h-3" />
                                                Kalan bakiyeyi ({formatCurrency(remaining)}) aşamazsınız.
                                            </p>
                                        )}
                                    </div>
                                )}

                                {/* Account */}
                                <div className="space-y-1.5">
                                    <Label>Kasa / Hesap <span className="text-destructive">*</span></Label>
                                    <Select value={accountId} onValueChange={setAccountId}>
                                        <SelectTrigger className="h-10">
                                            <SelectValue placeholder="Kasa seçin..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {accounts.map(acc => (
                                                <SelectItem key={acc.id} value={acc.id}>
                                                    {acc.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Description */}
                            <div className="space-y-1.5">
                                <Label className="text-muted-foreground font-normal">
                                    Tahsilat Açıklaması <span className="text-xs">(opsiyonel)</span>
                                </Label>
                                <Textarea
                                    placeholder="örn: Banka transferi ile alındı..."
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    className="resize-none h-18 min-h-[4rem]"
                                />
                            </div>

                            {/* Date picker */}
                            <div className="space-y-1.5">
                                <Label>Tahsilat Tarihi <span className="text-destructive">*</span></Label>
                                <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-10 w-full justify-start text-left font-normal gap-2"
                                        >
                                            <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                                            {format(date, "d MMMM yyyy", { locale: tr })}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={date}
                                            onSelect={(d) => { if (d) { setDate(d); setDatePickerOpen(false); } }}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Remaining balance (partial only) */}
                            {paymentType === "PARTIAL" && parsedAmount > 0 && !isOverLimit && (
                                <div className="rounded-lg bg-muted/50 border px-4 py-2.5 flex items-center justify-between animate-in fade-in duration-150">
                                    <span className="text-sm text-muted-foreground">Kalan Tutar (Ödeme Sonrası)</span>
                                    <span className={cn(
                                        "text-sm font-bold",
                                        afterPayment <= 0 ? "text-emerald-600" : "text-orange-600"
                                    )}>
                                        {formatCurrency(Math.max(0, afterPayment))}
                                    </span>
                                </div>
                            )}

                            {/* Error */}
                            {error && (
                                <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-2.5 flex items-start gap-2">
                                    <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                                    <p className="text-sm text-destructive">{error}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <DialogFooter className="px-6 py-4 border-t bg-muted/20">
                    <Button variant="outline" onClick={handleClose} disabled={isPending}>
                        İptal
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={!canSave}
                        className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        {isPending ? "Kaydediliyor..." : "Kaydet"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

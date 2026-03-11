"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type ControllerRenderProps } from "react-hook-form";
import { z } from "zod";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addPayment } from "@/lib/actions/payments";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { cn } from "@/lib/utils";

const paymentSchema = z.object({
    invoiceId: z.string(),
    amount: z.number().min(0.01, "Tutar 0'dan büyük olmalıdır"),
    accountId: z.string().min(1, "Hesap seçilmelidir"),
    date: z.date(),
    description: z.string().optional(),
});

interface AddPaymentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    invoice: {
        id: string;
        invoiceNumber: string;
        remainingBalance: number;
    };
    accounts: Array<{
        id: string;
        name: string;
        type: string;
    }>;
}

export function AddPaymentDialog({
    open,
    onOpenChange,
    invoice,
    accounts,
}: AddPaymentDialogProps) {
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const form = useForm<z.infer<typeof paymentSchema>>({
        resolver: zodResolver(paymentSchema),
        defaultValues: {
            invoiceId: invoice.id,
            amount: invoice.remainingBalance,
            accountId: "",
            date: new Date(),
            description: "",
        },
    });

    async function onSubmit(values: z.infer<typeof paymentSchema>) {
        setIsLoading(true);

        const result = await addPayment(values);

        if ("error" in result && result.error) {
            toast.error("Ödeme kaydedilemedi", {
                description: typeof result.error === "string" ? result.error : "Bir hata oluştu",
            });
        } else {
            toast.success("Ödeme başarıyla kaydedildi", {
                description: `${invoice.invoiceNumber} numaralı fatura için ödeme alındı.`,
            });
            form.reset();
            onOpenChange(false);
            router.refresh();
        }

        setIsLoading(false);
    }

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Tahsilat Ekle</DialogTitle>
                    <DialogDescription>
                        {invoice.invoiceNumber} - Kalan: {formatCurrency(invoice.remainingBalance)}
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="date"
                            render={({ field }: { field: ControllerRenderProps<z.infer<typeof paymentSchema>, "date"> }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel>Tarih</FormLabel>
                                    <FormControl>
                                        <DatePickerWheel
                                            value={field.value}
                                            onChange={field.onChange}
                                            placeholder="Tarih seçin"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }: { field: ControllerRenderProps<z.infer<typeof paymentSchema>, "amount"> }) => (
                                <FormItem>
                                    <FormLabel>Tutar</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            placeholder="0.00"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="accountId"
                            render={({ field }: { field: ControllerRenderProps<z.infer<typeof paymentSchema>, "accountId"> }) => (
                                <FormItem>
                                    <FormLabel>Hesap</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Ödeme alınacak hesap" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {accounts.length === 0 ? (
                                                <div className="p-2 text-sm text-muted-foreground">
                                                    Henüz hesap oluşturulmamış
                                                </div>
                                            ) : (
                                                accounts.map((account) => (
                                                    <SelectItem key={account.id} value={account.id}>
                                                        {account.name} ({account.type === "CASH" ? "Kasa" : "Banka"})
                                                    </SelectItem>
                                                ))
                                            )}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }: { field: ControllerRenderProps<z.infer<typeof paymentSchema>, "description"> }) => (
                                <FormItem>
                                    <FormLabel>Açıklama (Opsiyonel)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Ödeme ile ilgili not..."
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex gap-2 justify-end pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isLoading}
                            >
                                İptal
                            </Button>
                            <Button type="submit" disabled={isLoading || accounts.length === 0}>
                                {isLoading ? "Kaydediliyor..." : "Ödeme Kaydet"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowRightLeft, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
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
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { cn } from "@/lib/utils";
import { transferFunds } from "@/lib/actions/accounts";
import { toast } from "sonner";

const formSchema = z.object({
    targetAccountId: z.string().min(1, "Hedef hesap seçilmelidir"),
    amount: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
        message: "Geçerli bir tutar giriniz",
    }),
    date: z.date(),
    description: z.string().optional(),
});

interface TransferDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentAccountId: string;
    accounts: any[]; // List of potential target accounts
}

export function TransferDialog({ open, onOpenChange, currentAccountId, accounts }: TransferDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            targetAccountId: "",
            amount: "",
            date: new Date(),
            description: "",
        },
    });

    const targetAccounts = accounts.filter(a => a.id !== currentAccountId);

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsSubmitting(true);
        try {
            const result = await transferFunds({
                sourceAccountId: currentAccountId,
                targetAccountId: values.targetAccountId,
                amount: Number(values.amount),
                date: values.date,
                description: values.description,
            });

            if (result.error) {
                toast.error(typeof result.error === "string" ? result.error : "Transfer başarısız");
            } else {
                toast.success("Transfer başarıyla gerçekleşti");
                onOpenChange(false);
                form.reset();
            }
        } catch (error) {
            toast.error("Bir hata oluştu");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ArrowRightLeft className="w-5 h-5" />
                        Para Transferi Yap
                    </DialogTitle>
                    <DialogDescription>
                        Bu hesaptan başka bir hesaba para aktarın.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="targetAccountId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Hedef Hesap</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Hesap seçin..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {targetAccounts.map((account) => (
                                                <SelectItem key={account.id} value={account.id}>
                                                    {account.name} ({account.currency})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tutar</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="date"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Tarih</FormLabel>
                                        <DatePickerWheel
                                            value={field.value}
                                            onChange={field.onChange}
                                            placeholder="Tarih seçin"
                                        />
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Açıklama (Opsiyonel)</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="Örn: Virman, Borç ödeme..." />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Aktarılıyor..." : "Transferi Tamamla"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

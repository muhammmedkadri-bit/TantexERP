"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Wrench } from "lucide-react";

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
import { reconcileBalance } from "@/lib/actions/accounts";
import { toast } from "sonner";

const formSchema = z.object({
    realBalance: z.string().refine((val) => !isNaN(Number(val)), {
        message: "Geçerli bir tutar giriniz",
    }),
    description: z.string().optional(),
});

interface ReconcileDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accountId: string;
    systemBalance: number;
    currency: string;
}

export function ReconcileDialog({ open, onOpenChange, accountId, systemBalance, currency }: ReconcileDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [enteredBalance, setEnteredBalance] = useState<number | null>(null);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            realBalance: "",
            description: "",
        },
    });

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('tr-TR', { style: 'currency', currency }).format(val);
    };

    const difference = enteredBalance !== null ? enteredBalance - systemBalance : 0;

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsSubmitting(true);
        try {
            const result = await reconcileBalance({
                accountId,
                realBalance: Number(values.realBalance),
                description: values.description,
            });

            if (result.error) {
                toast.error(typeof result.error === "string" ? result.error : "Eşitleme başarısız");
            } else {
                toast.success("Bakiye başarıyla eşitlendi");
                onOpenChange(false);
                form.reset();
                setEnteredBalance(null);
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
                        <Wrench className="w-5 h-5" />
                        Bakiye Düzeltme (Mutabakat)
                    </DialogTitle>
                    <DialogDescription>
                        Sistemdeki bakiye ile gerçekteki bakiyeyi eşitleyin. Sistem aradaki fark için otomatik düzeltme kaydı oluşturacaktır.
                    </DialogDescription>
                </DialogHeader>

                <div className="bg-muted p-4 rounded-lg space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Sistem Bakiyesi:</span>
                        <span className="font-semibold">{formatCurrency(systemBalance)}</span>
                    </div>
                    {enteredBalance !== null && (
                        <>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Fiili Bakiye:</span>
                                <span className="font-semibold">{formatCurrency(enteredBalance)}</span>
                            </div>
                            <div className="border-t border-border/50 pt-2 flex justify-between font-medium">
                                <span>Fark (Düzeltme Tutarı):</span>
                                <span className={difference > 0 ? "text-green-600" : difference < 0 ? "text-red-600" : ""}>
                                    {formatCurrency(difference)}
                                </span>
                            </div>
                        </>
                    )}
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="realBalance"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Şu an kasada/bankada ne kadar var?</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            {...field}
                                            onChange={(e) => {
                                                field.onChange(e);
                                                setEnteredBalance(e.target.value ? Number(e.target.value) : null);
                                            }}
                                            className="text-lg font-bold"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Açıklama (Opsiyonel)</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="Örn: Haftalık sayım farkı, yuvarlama..." />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="submit" disabled={isSubmitting || enteredBalance === null}>
                                {isSubmitting ? "Eşitleniyor..." : "Farkı Kaydet ve Eşitle"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

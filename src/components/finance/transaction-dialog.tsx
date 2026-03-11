"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Minus, CalendarIcon } from "lucide-react";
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
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { createManualTransaction } from "@/lib/actions/accounts";
import { toast } from "sonner";

import { DatePickerWheel } from "@/components/ui/date-picker-wheel";

const formSchema = z.object({
    amount: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
        message: "Geçerli bir tutar giriniz",
    }),
    date: z.date(),
    description: z.string().optional(),
    category: z.string().optional(),
});

interface TransactionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accountId: string;
}

export function TransactionDialog({ open, onOpenChange, accountId }: TransactionDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [type, setType] = useState<"IN" | "OUT">("IN");

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            amount: "",
            date: new Date(),
            description: "",
            category: "",
        },
    });

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsSubmitting(true);
        try {
            const result = await createManualTransaction({
                accountId,
                type,
                amount: Number(values.amount),
                date: values.date,
                description: values.description,
                category: values.category,
            });

            if (result.error) {
                toast.error(typeof result.error === "string" ? result.error : "İşlem başarısız");
            } else {
                toast.success("İşlem başarıyla eklendi");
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
                    <DialogTitle>
                        {type === "IN" ? "Para Girişi Ekle" : "Para Çıkışı Ekle"}
                    </DialogTitle>
                    <DialogDescription>
                        Hesaba manuel olarak gelir veya gider işleyin.
                    </DialogDescription>
                </DialogHeader>

                <Tabs value={type} onValueChange={(v) => setType(v as "IN" | "OUT")} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                        <TabsTrigger value="IN" className="data-[state=active]:bg-green-100 data-[state=active]:text-green-700">Para Girişi</TabsTrigger>
                        <TabsTrigger value="OUT" className="data-[state=active]:bg-red-100 data-[state=active]:text-red-700">Para Çıkışı</TabsTrigger>
                    </TabsList>
                </Tabs>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tutar</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" {...field} className="text-lg font-semibold" />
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

                        </div>

                        <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Kategori (Opsiyonel)</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="Örn: Kira, Satış, Masraf..." />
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
                                    <FormLabel>Açıklama</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="İşlem açıklaması girin..." />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="submit" disabled={isSubmitting} variant={type === "IN" ? "default" : "destructive"}>
                                {isSubmitting ? "Kaydediliyor..." : type === "IN" ? "Girişi Kaydet" : "Çıkışı Kaydet"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

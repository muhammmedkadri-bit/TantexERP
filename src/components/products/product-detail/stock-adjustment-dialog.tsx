"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Boxes, ArrowRightLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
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
import { Textarea } from "@/components/ui/textarea";
import { adjustStock } from "@/lib/actions/stock";

const formSchema = z.object({
    type: z.enum(["ADJUSTMENT_IN", "ADJUSTMENT_OUT"]),
    quantity: z.number().min(0.0001, "Miktar 0'dan büyük olmalıdır"),
    description: z.string().min(1, "Açıklama girilmelidir"),
});

type FormValues = z.infer<typeof formSchema>;

interface StockAdjustmentDialogProps {
    productId: string;
    productName: string;
}

export function StockAdjustmentDialog({ productId, productName }: StockAdjustmentDialogProps) {
    const [open, setOpen] = useState(false);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            description: "",
            quantity: 0,
            // @ts-ignore - Valid initial state even if schema denies it for submission
            type: undefined,
        },
    });

    async function onSubmit(values: FormValues) {
        try {
            const formData = {
                ...values,
                productId,
                warehouseId: "default-warehouse",
            };

            const result = await adjustStock(formData);

            if (result.error) {
                toast.error(result.error);
                return;
            }

            toast.success("Stok başarıyla güncellendi");
            form.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Bir hata oluştu");
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <ArrowRightLeft className="h-4 w-4" />
                    Stok Düzeltme
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Hızlı Stok Düzeltme</DialogTitle>
                    <DialogDescription>
                        {productName} için manuel stok ekleme veya çıkarma işlemi yapın.
                        Bu işlem kasayı etkilemez.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>İşlem Tipi</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="İşlem seçiniz" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="ADJUSTMENT_IN">
                                                🟢 Stok Ekle (Sayım Fazlası vb.)
                                            </SelectItem>
                                            <SelectItem value="ADJUSTMENT_OUT">
                                                🔴 Stok Çıkar (Hasar, Kayıp vb.)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="quantity"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Miktar</FormLabel>
                                    <FormControl>
                                        <Input type="number" step="0.01" {...field} />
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
                                        <Textarea
                                            placeholder="Örn: Yıl sonu sayım farkı, Kargo hasarı..."
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="submit">Kaydet</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

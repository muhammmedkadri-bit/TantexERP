"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { createAccount } from "@/lib/actions/accounts";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const accountSchema = z.object({
    name: z.string().min(2, "Hesap adı en az 2 karakter olmalıdır"),
    type: z.enum(["CASH", "BANK"]),
    currency: z.enum(["TRY", "USD", "EUR"]),
});

interface AddAccountDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AddAccountDialog({ open, onOpenChange }: AddAccountDialogProps) {
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const form = useForm<z.infer<typeof accountSchema>>({
        resolver: zodResolver(accountSchema),
        defaultValues: {
            name: "",
            type: "CASH",
            currency: "TRY",
        },
    });

    async function onSubmit(values: z.infer<typeof accountSchema>) {
        setIsLoading(true);

        const result = await createAccount(values);

        if (result.error) {
            toast.error("Hesap oluşturulamadı", {
                description: typeof result.error === "string" ? result.error : "Bir hata oluştu",
            });
        } else {
            toast.success("Hesap başarıyla oluşturuldu");
            form.reset();
            onOpenChange(false);
            router.refresh();
        }

        setIsLoading(false);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Yeni Hesap Ekle</DialogTitle>
                    <DialogDescription>
                        Kasa veya banka hesabı ekleyin
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Hesap Adı</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Merkez Kasa, İş Bankası..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Hesap Tipi</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Tip seçin" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="CASH">Nakit</SelectItem>
                                            <SelectItem value="BANK">Banka</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="currency"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Para Birimi</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Para birimi seçin" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="TRY">₺ Türk Lirası (TRY)</SelectItem>
                                            <SelectItem value="USD">$ Dolar (USD)</SelectItem>
                                            <SelectItem value="EUR">€ Euro (EUR)</SelectItem>
                                        </SelectContent>
                                    </Select>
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
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Oluşturuluyor..." : "Hesap Oluştur"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

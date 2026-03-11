"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil } from "lucide-react";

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
    FormDescription,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
    createPriceList,
    updatePriceList,
} from "@/lib/actions/price-lists";
import {
    priceListSchema,
    type PriceListFormValues,
} from "@/lib/validations/price-lists";

interface PriceListDialogProps {
    priceList?: any; // Using any for simplicity, ideally should be the Prisma type
    trigger?: React.ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export function PriceListDialog({
    priceList,
    trigger,
    open: controlledOpen,
    onOpenChange: controlledOnOpenChange,
}: PriceListDialogProps) {
    const [internalOpen, setInternalOpen] = useState(false);
    const router = useRouter();

    const isinternalControlled = controlledOpen === undefined;
    const open = isinternalControlled ? internalOpen : controlledOpen;
    const setOpen = isinternalControlled ? setInternalOpen : controlledOnOpenChange!;

    const form = useForm<PriceListFormValues>({
        resolver: zodResolver(priceListSchema) as any,
        defaultValues: {
            name: "",
            type: "FIXED",
            adjustmentRate: 0,
            isDefault: false,
            isActive: true,
        },
    });

    useEffect(() => {
        if (priceList) {
            form.reset({
                name: priceList.name,
                type: priceList.type,
                adjustmentRate: priceList.adjustmentRate ? Number(priceList.adjustmentRate) : 0,
                isDefault: priceList.isDefault,
                isActive: priceList.isActive,
            });
        } else {
            form.reset({
                name: "",
                type: "FIXED",
                adjustmentRate: 0,
                isDefault: false,
                isActive: true,
            });
        }
    }, [priceList, form, open]);

    const watchType = form.watch("type");

    async function onSubmit(data: PriceListFormValues) {
        try {
            let result;
            if (priceList) {
                result = await updatePriceList(priceList.id, data);
            } else {
                result = await createPriceList(data);
            }

            if (result.success) {
                toast.success(
                    priceList ? "Fiyat listesi güncellendi." : "Fiyat listesi oluşturuldu."
                );
                setOpen(false);
                router.refresh();
            } else {
                toast.error(result.error);
            }
        } catch (error) {
            toast.error("Bir hata oluştu.");
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant={priceList ? "ghost" : "default"} size={priceList ? "icon" : "default"}>
                        {priceList ? <Pencil className="h-4 w-4" /> : <><Plus className="mr-2 h-4 w-4" /> Yeni Liste Ekle</>}
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>
                        {priceList ? "Fiyat Listesini Düzenle" : "Yeni Fiyat Listesi"}
                    </DialogTitle>
                    <DialogDescription>
                        Fiyat listesi detaylarını giriniz.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Liste Adı</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Örn: Perakende, Toptan, Kredi Kartı..." {...field} />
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
                                    <FormLabel>Liste Türü</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Tür seçiniz" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="FIXED">Sabit Fiyatlı (Manuel)</SelectItem>
                                            <SelectItem value="DYNAMIC">Dinamik (% Oranlı)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {watchType === "DYNAMIC" && (
                            <FormField
                                control={form.control}
                                name="adjustmentRate"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Değişim Oranı (%)</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                placeholder="Örn: 10 (Artış), -5 (İndirim)"
                                                {...field}
                                                value={field.value ?? ""}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                            />
                                        </FormControl>
                                        <FormDescription>
                                            Baz fiyata uygulanacak % oran. Pozitif değer zam, negatif değer indirim yapar.
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        <FormField
                            control={form.control}
                            name="isDefault"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                    <FormControl>
                                        <Checkbox
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                        <FormLabel>Varsayılan Liste</FormLabel>
                                        <FormDescription>
                                            Otomatik seçilen liste olarak ayarla.
                                        </FormDescription>
                                    </div>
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

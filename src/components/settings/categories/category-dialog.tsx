"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { CategoryType } from "@prisma/client";
import { IconPicker } from "@/components/ui/icon-picker";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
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
import { Button } from "@/components/ui/button";
import { createCategory, updateCategory } from "@/lib/actions/categories";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const categorySchema = z.object({
    name: z.string().min(1, "Kategori adı boş olamaz"),
    icon: z.string().optional().nullable(),
    color: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: CategoryType;
    category?: any; // For editing
    onSuccess?: () => void;
}

const PRESET_COLORS = [
    "#ef4444", "#f97316", "#f59e0b", "#10b981",
    "#3b82f6", "#6366f1", "#8b5cf6", "#d946ef",
    "#71717a", "#4b5563"
];

export function CategoryDialog({
    open,
    onOpenChange,
    type,
    category,
    onSuccess,
}: CategoryDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            name: category?.name || "",
            icon: category?.icon || "Tag",
            color: category?.color || PRESET_COLORS[0],
            description: category?.description || "",
        },
    });

    // Reset form when category changes or dialog opens
    useEffect(() => {
        if (open) {
            form.reset({
                name: category?.name || "",
                icon: category?.icon || "Tag",
                color: category?.color || PRESET_COLORS[0],
                description: category?.description || "",
            });
        }
    }, [category, open, form]);

    const onSubmit = async (values: CategoryFormValues) => {
        setIsSubmitting(true);
        try {
            let result;
            if (category) {
                result = await updateCategory(category.id, values);
            } else {
                result = await createCategory({ ...values, type });
            }

            if (result.success) {
                toast.success(category ? "Kategori güncellendi" : "Kategori oluşturuldu");
                onOpenChange(false);
                form.reset();
                onSuccess?.();
            } else {
                toast.error(result.error as string || "Bir hata oluştu");
            }
        } catch (error: any) {
            toast.error(error.message || "Beklenmedik bir hata oluştu");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getTypeLabel = (type: CategoryType) => {
        switch (type) {
            case "SALE": return "Satış";
            case "EXPENSE": return "Gider";
            case "EMPLOYEE": return "Çalışan";
            case "CITY": return "Şehir/Bölge";
            case "PRODUCT": return "Ürün";
            case "BRAND": return "Marka";
            default: return type;
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>
                        {category ? "Kategoriyi Düzenle" : `Yeni ${getTypeLabel(type)} Kategorisi`}
                    </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Kategori Adı</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder="Örn: Perakende" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="icon"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>İkon Seçimi</FormLabel>
                                    <FormControl>
                                        <IconPicker
                                            value={field.value}
                                            onChange={field.onChange}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="color"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Renk Seçimi</FormLabel>
                                    <FormControl>
                                        <div className="flex flex-wrap gap-2">
                                            {PRESET_COLORS.map((color) => (
                                                <button
                                                    key={color}
                                                    type="button"
                                                    className={cn(
                                                        "size-8 rounded-full border-2 transition-all",
                                                        field.value === color
                                                            ? "border-black scale-110 shadow-sm"
                                                            : "border-transparent hover:scale-105"
                                                    )}
                                                    style={{ backgroundColor: color }}
                                                    onClick={() => field.onChange(color)}
                                                />
                                            ))}
                                        </div>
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
                                        <Input {...field} value={field.value || ""} placeholder="Kısa bir açıklama..." />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter className="pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                İptal
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Kaydediliyor..." : "Kaydet"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

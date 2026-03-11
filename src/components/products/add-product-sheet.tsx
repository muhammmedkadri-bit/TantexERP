"use client";

import { useForm, ControllerRenderProps, FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useState } from "react";

import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Plus, Package } from "lucide-react";
import { createProduct } from "@/lib/actions/products";

const productSchema = z.object({
    name: z.string().min(2, "Ürün adı en az 2 karakter olmalıdır"),
    sku: z.string().optional(),
    barcode: z.string().optional(),
    unit: z.string().default("Adet"),
    purchasePrice: z.coerce.number().optional().or(z.literal(0)),
    sellingPrice: z.coerce.number().min(0, "Satış fiyatı 0'dan küçük olamaz"),
    taxRate: z.coerce.number().default(20),
    stock: z.coerce.number().optional().default(0),
    warehouseId: z.string().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface AddProductSheetProps {
    warehouses: any[];
}

export function AddProductSheet({ warehouses }: AddProductSheetProps) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Find default warehouse (Ana Depo or Merkez Depo or First one)
    const defaultWarehouseId = warehouses.find(w => w.name === "Ana Depo" || w.name === "Merkez Depo")?.id || warehouses[0]?.id || "";

    const form = useForm<any>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            name: "",
            sku: "",
            barcode: "",
            unit: "Adet",
            purchasePrice: 0,
            sellingPrice: 0,
            taxRate: 20,
            stock: 0,
            warehouseId: defaultWarehouseId,
        },
    });

    async function onSubmit(values: any) {
        setIsSubmitting(true);
        const result = await createProduct(values);
        setIsSubmitting(false);

        if (result.error) {
            toast.error(typeof result.error === "string" ? result.error : "Bir hata oluştu");
        } else {
            toast.success("Ürün başarıyla oluşturuldu.");
            form.reset();
            // Reset to defaults again to ensure warehouse is selected
            form.setValue("warehouseId", defaultWarehouseId);
            setOpen(false);
        }
    }

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button className="flex items-center gap-2">
                    <Plus className="size-4" /> Yeni Ürün Ekle
                </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Package className="size-4 text-primary" />
                        </div>
                        <SheetTitle>Yeni Ürün / Hizmet</SheetTitle>
                    </div>
                    <SheetDescription>
                        Envanterinize yeni bir ürün veya hizmet tanımlayın.
                    </SheetDescription>
                </SheetHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-4 py-6">
                        <FormField
                            control={form.control as any}
                            name="name"
                            render={({ field }: { field: any }) => (
                                <FormItem>
                                    <FormLabel>Ürün Adı</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Örn: Kablosuz Mouse" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="stock"
                                render={({ field }: { field: any }) => (
                                    <FormItem>
                                        <FormLabel>Başlangıç Miktarı (Stok)</FormLabel>
                                        <FormControl>
                                            <Input type="number" min="0" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="warehouseId"
                                render={({ field }: { field: any }) => (
                                    <FormItem>
                                        <FormLabel>Giriş Yapılacak Depo</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Depo seçiniz" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {warehouses.length > 0 ? (
                                                    warehouses.map(w => (
                                                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                                                    ))
                                                ) : (
                                                    <SelectItem value="default" disabled>Depo Bulunamadı</SelectItem>
                                                )}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="sku"
                                render={({ field }: { field: any }) => (
                                    <FormItem>
                                        <FormLabel>Stok Kodu (SKU)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Otomatik" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="barcode"
                                render={({ field }: { field: any }) => (
                                    <FormItem>
                                        <FormLabel>Barkod</FormLabel>
                                        <FormControl>
                                            <Input placeholder="869..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control as any}
                            name="unit"
                            render={({ field }: { field: any }) => (
                                <FormItem>
                                    <FormLabel>Birim</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Birim seçiniz" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="Adet">Adet</SelectItem>
                                            <SelectItem value="Kg">Kilogram (Kg)</SelectItem>
                                            <SelectItem value="Saat">Saat</SelectItem>
                                            <SelectItem value="Koli">Koli</SelectItem>
                                            <SelectItem value="Litre">Litre</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="pt-2">
                            <h4 className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wider">Fiyatlandırma</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control as any}
                                    name="purchasePrice"
                                    render={({ field }: { field: any }) => (
                                        <FormItem>
                                            <FormLabel>Alış Fiyatı</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="0.01" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control as any}
                                    name="sellingPrice"
                                    render={({ field }: { field: any }) => (
                                        <FormItem>
                                            <FormLabel>Satış Fiyatı</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="0.01" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <FormField
                            control={form.control as any}
                            name="taxRate"
                            render={({ field }: { field: any }) => (
                                <FormItem>
                                    <FormLabel>KDV Oranı</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="KDV seçiniz" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="0">%0</SelectItem>
                                            <SelectItem value="1">%1</SelectItem>
                                            <SelectItem value="10">%10</SelectItem>
                                            <SelectItem value="20">%20</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end gap-3 pt-6">
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Vazgeç
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Kaydediliyor..." : "Ürünü Kaydet"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </SheetContent>
        </Sheet>
    );
}

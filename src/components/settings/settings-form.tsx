"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState } from "react";
import { toast } from "sonner";
import { Save, Building2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { updateSettings } from "@/lib/actions/settings";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const settingsSchema = z.object({
    companyName: z.string().min(1, "Şirket adı zorunludur"),
    email: z.string().optional(), // We'll validate format manually or simply allow string
    phone: z.string().optional(),
    address: z.string().optional(),
    taxId: z.string().optional(),
    taxOffice: z.string().optional(),
    logoUrl: z.string().optional(),
    currency: z.string().min(1, "Para birimi zorunludur"),
});

interface SettingsFormProps {
    initialSettings: any;
}

export function SettingsForm({ initialSettings }: SettingsFormProps) {
    const [isSaving, setIsSaving] = useState(false);

    const form = useForm<z.infer<typeof settingsSchema>>({
        resolver: zodResolver(settingsSchema),
        defaultValues: {
            companyName: initialSettings?.companyName || "Şirket Adı",
            email: initialSettings?.email || "",
            phone: initialSettings?.phone || "",
            address: initialSettings?.address || "",
            taxId: initialSettings?.taxId || "",
            taxOffice: initialSettings?.taxOffice || "",
            logoUrl: initialSettings?.logoUrl || "",
            currency: initialSettings?.currency || "TRY",
        },
    });

    async function onSubmit(values: z.infer<typeof settingsSchema>) {
        setIsSaving(true);
        try {
            const result = await updateSettings(values);
            if (result.error) {
                toast.error(result.error);
                return;
            }
            toast.success("Ayarlar başarıyla kaydedildi");
        } catch (error) {
            toast.error("Kaydetme işlemi sırasında bir hata oluştu");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {/* Company Info Card */}
                    <Card className="col-span-2">
                        <CardHeader>
                            <CardTitle>Firma Bilgileri</CardTitle>
                            <CardDescription>
                                Fatura ve tekliflerde görünecek şirket bilgilerinizi düzenleyin.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="companyName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Şirket Ünvanı</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Şirketinizin tam adı..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>E-Posta</FormLabel>
                                            <FormControl>
                                                <Input placeholder="info@company.com" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="phone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Telefon</FormLabel>
                                            <FormControl>
                                                <Input placeholder="+90 555 123 45 67" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <FormField
                                control={form.control}
                                name="address"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Adres</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Şirket adresi..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* Logo & Tax Info Card */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Logo ve Vergi</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <FormField
                                control={form.control}
                                name="logoUrl"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col items-center space-y-4">
                                        <Avatar className="h-24 w-24">
                                            <AvatarImage src={field.value || undefined} />
                                            <AvatarFallback className="bg-muted text-2xl">LOG</AvatarFallback>
                                        </Avatar>
                                        <FormControl>
                                            <div className="w-full">
                                                <Input
                                                    placeholder="Logo URL (https://...)"
                                                    {...field}
                                                />
                                                <FormDescription className="text-xs text-center mt-1">
                                                    Şimdilik sadece resim bağlantısı destekleniyor.
                                                </FormDescription>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Separator />

                            <div className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="taxOffice"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Vergi Dairesi</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Vergi Dairesi" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="taxId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Vergi No / T.C.</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Vergi Numarası" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-end">
                    <Button type="submit" size="lg" disabled={isSaving} className="gap-2">
                        <Save className="h-4 w-4" />
                        {isSaving ? "Kaydediliyor..." : "Ayarları Kaydet"}
                    </Button>
                </div>
            </form>
        </Form>
    );
}

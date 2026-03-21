"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ContactType } from "@prisma/client";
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
import { Plus, UserPlus } from "lucide-react";
import { createContact } from "@/lib/actions/contacts";
import { AnimatedButton } from "@/components/ui/animated-button";

const contactSchema = z.object({
    name: z.string().min(2, "İsim en az 2 karakter olmalıdır"),
    type: z.nativeEnum(ContactType),
    taxId: z.string().optional(),
    taxOffice: z.string().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email("Geçerli bir e-posta adresi giriniz").optional().or(z.literal("")),
});

type ContactFormValues = z.infer<typeof contactSchema>;

interface AddContactSheetProps {
    defaultType?: ContactType;
    label?: string;
    buttonVariant?: "default" | "blue-glass" | "emerald-glass" | "red-glass";
}

export function AddContactSheet({ defaultType = ContactType.CUSTOMER, label, buttonVariant = "default" }: AddContactSheetProps) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<ContactFormValues>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            name: "",
            type: defaultType,
            taxId: "",
            taxOffice: "",
            address: "",
            phone: "",
            email: "",
        },
    });

    // Reset form with new default type when props change
    if (form.watch("type") !== defaultType && !form.formState.isDirty) {
        form.setValue("type", defaultType);
    }

    async function onSubmit(values: ContactFormValues) {
        // Ensure type defaults to prop if somehow missing
        values.type = defaultType;

        setIsSubmitting(true);
        const result = await createContact(values);
        setIsSubmitting(false);

        if (result.error) {
            toast.error(typeof result.error === "string" ? result.error : "Bir hata oluştu");
        } else {
            toast.success("Cari başarıyla oluşturuldu.");
            form.reset({
                name: "",
                type: defaultType,
                taxId: "",
                taxOffice: "",
                address: "",
                phone: "",
                email: "",
            });
            setOpen(false);
        }
    }

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <AnimatedButton
                    label={label ?? (defaultType === ContactType.VENDOR ? "Yeni Tedarikçi Oluştur" : "Yeni Müşteri Oluştur")}
                    icon={UserPlus}
                    variant={buttonVariant}
                />
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
                <SheetHeader>
                    <SheetTitle>Yeni Cari Hesap</SheetTitle>
                    <SheetDescription>
                        {defaultType === "CUSTOMER" ? "Yeni bir müşteri oluşturun." : "Yeni bir tedarikçi oluşturun."}
                    </SheetDescription>
                </SheetHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-6">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Ticari Ünvan / Ad Soyad</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Örn: ABC Teknoloji Ltd. Şti." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        {/* Hidden input to keep type in form data */}
                        <input type="hidden" {...form.register("type")} value={defaultType} />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="taxId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Vergi / T.C. No</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="taxOffice"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Vergi Dairesi</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Telefon</FormLabel>
                                    <FormControl>
                                        <Input placeholder="05xx..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>E-posta</FormLabel>
                                    <FormControl>
                                        <Input placeholder="ornek@mail.com" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="address"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Adres</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="flex justify-end gap-3 pt-4">
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Vazgeç
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Kaydediliyor..." : "Kaydet"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </SheetContent>
        </Sheet>
    );
}

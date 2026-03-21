"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Building2, IdCard, Landmark, Mail, Map, MapPin, MapPinned, Phone, Loader2 } from "lucide-react";
import { createContact } from "@/lib/actions/contacts";

// ── Minimal contact shape returned to parent ──────────────────────────────────
export interface QuickContact {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    taxId?: string | null;
    taxOffice?: string | null;
    city?: string | null;
    district?: string | null;
    address?: string | null;
    type: string;
}

// ── Zod schema ────────────────────────────────────────────────────────────────
const schema = z.object({
    name: z.string().min(2, "Unvan en az 2 karakter olmalıdır"),
    taxId: z.string().optional(),
    taxOffice: z.string().optional(),
    email: z.string().email("Geçerli e-posta giriniz").optional().or(z.literal("")),
    phone: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    district: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

// ── Props ─────────────────────────────────────────────────────────────────────
interface ContactQuickCreateDialogProps {
    isOpen: boolean;
    onClose: () => void;
    initialName?: string;
    onSuccess: (contact: QuickContact) => void;
    contactType?: "CUSTOMER" | "VENDOR" | "BOTH";
}

export function ContactQuickCreateDialog({
    isOpen,
    onClose,
    initialName = "",
    onSuccess,
    contactType = "CUSTOMER",
}: ContactQuickCreateDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: initialName,
            taxId: "",
            taxOffice: "",
            email: "",
            phone: "",
            address: "",
            city: "",
            district: "",
        },
    });

    // Reset form whenever dialog opens with a (possibly new) initialName
    const handleOpenChange = (open: boolean) => {
        if (!open) {
            onClose();
            form.reset();
        }
    };

    // 🔑 Auto-fill: sync the search query into the name field each time the dialog opens
    useEffect(() => {
        if (isOpen) {
            form.setValue("name", initialName || "");
        }
    }, [isOpen, initialName, form]);

    const onSubmit = async (values: FormValues) => {
        if (isSubmitting) return;
        setIsSubmitting(true);

        try {
            const result = await createContact({
                name: values.name,
                type: contactType,
                taxId: values.taxId || undefined,
                taxOffice: values.taxOffice || undefined,
                email: values.email || undefined,
                phone: values.phone || undefined,
                address: values.address || undefined,
            });

            if (result && "error" in result) {
                const errMsg =
                    typeof result.error === "string"
                        ? result.error
                        : Object.values(result.error as object)
                              .flat()
                              .join(", ");
                toast.error("Cari oluşturulamadı", { description: errMsg });
                return;
            }

            toast.success(`"${values.name}" başarıyla oluşturuldu`);

            // Now we have the actual DB record id via result.contact.id
            onSuccess({
                id: result.contact.id,
                name: values.name,
                email: values.email || null,
                phone: values.phone || null,
                taxId: values.taxId || null,
                taxOffice: values.taxOffice || null,
                city: values.city || null,
                district: values.district || null,
                address: values.address || null,
                type: contactType,
            });

            form.reset();
            onClose();
        } catch {
            toast.error("Beklenmeyen bir hata oluştu");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            {/* DialogContent renders via Portal — safely OUTSIDE any parent <form> */}
            <DialogContent className="sm:max-w-[540px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-primary" />
                        Hızlı Cari Oluştur
                    </DialogTitle>
                    <DialogDescription>
                        Temel bilgileri doldurun. Detayları daha sonra Cari sayfasından güncelleyebilirsiniz.
                    </DialogDescription>
                </DialogHeader>

                {/* This <form> is INSIDE the Dialog portal, never nested in parent <form> */}
                <form 
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit(onSubmit)(e);
                    }} 
                    className="space-y-4 mt-2"
                >
                    {/* Unvan */}
                    <div className="space-y-1.5">
                        <Label htmlFor="qc-name" className="flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                            Firma / Kişi Unvanı <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="qc-name"
                            {...form.register("name")}
                            placeholder="Örn: ABC Tekstil A.Ş."
                            className="h-10"
                            autoFocus
                        />
                        {form.formState.errors.name && (
                            <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                        )}
                    </div>

                    {/* VKN + Vergi Dairesi */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-taxId" className="flex items-center gap-2">
                                <IdCard className="w-3.5 h-3.5 text-muted-foreground" />
                                Vergi No / TC No
                            </Label>
                            <Input
                                id="qc-taxId"
                                {...form.register("taxId")}
                                placeholder="1234567890"
                                className="h-10 font-mono"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-taxOffice" className="flex items-center gap-2">
                                <Landmark className="w-3.5 h-3.5 text-muted-foreground" />
                                Vergi Dairesi
                            </Label>
                            <Input
                                id="qc-taxOffice"
                                {...form.register("taxOffice")}
                                placeholder="Örn: Şişli V.D."
                                className="h-10"
                            />
                        </div>
                    </div>

                    {/* E-posta + Telefon */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-email" className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                                E-Posta
                            </Label>
                            <Input
                                id="qc-email"
                                type="email"
                                {...form.register("email")}
                                placeholder="ornek@sirket.com"
                                className="h-10"
                            />
                            {form.formState.errors.email && (
                                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-phone" className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                                Telefon
                            </Label>
                            <Input
                                id="qc-phone"
                                {...form.register("phone")}
                                placeholder="+90 555 123 4567"
                                className="h-10"
                            />
                        </div>
                    </div>

                    {/* Adres */}
                    <div className="space-y-1.5">
                        <Label htmlFor="qc-address" className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                            Adres
                        </Label>
                        <Textarea
                            id="qc-address"
                            {...form.register("address")}
                            placeholder="Açık fatura adresi..."
                            className="min-h-[68px] resize-none bg-background"
                        />
                    </div>

                    {/* İl + İlçe */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-city" className="flex items-center gap-2">
                                <Map className="w-3.5 h-3.5 text-muted-foreground" />
                                İl
                            </Label>
                            <Input
                                id="qc-city"
                                {...form.register("city")}
                                placeholder="Örn: İstanbul"
                                className="h-10"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="qc-district" className="flex items-center gap-2">
                                <MapPinned className="w-3.5 h-3.5 text-muted-foreground" />
                                İlçe
                            </Label>
                            <Input
                                id="qc-district"
                                {...form.register("district")}
                                placeholder="Örn: Şişli"
                                className="h-10"
                            />
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            İptal
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="min-w-[120px]">
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Kaydediliyor...
                                </>
                            ) : (
                                "Cari Oluştur"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

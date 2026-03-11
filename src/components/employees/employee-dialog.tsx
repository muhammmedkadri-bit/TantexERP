"use client";

import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { IconPicker } from "@/components/ui/icon-picker";
import { CalendarIcon, Plus } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { createEmployee } from "@/lib/actions/employees";
import { toast } from "sonner";

export function EmployeeDialog() {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState<Date>(new Date());
    const [selectedIcon, setSelectedIcon] = useState<string>("User");

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData(e.currentTarget);
        const name = formData.get("name") as string;
        const position = formData.get("position") as string;
        const salary = parseFloat(formData.get("salary") as string);
        const iban = formData.get("iban") as string;

        const result = await createEmployee({
            name,
            position,
            salary,
            iban: iban || undefined,
            startDate,
            icon: selectedIcon,
        });

        setLoading(false);

        if (result.error) {
            toast.error("Hata", {
                description: typeof result.error === "string"
                    ? result.error
                    : "Personel oluşturulamadı",
            });
        } else {
            toast.success("Başarılı", {
                description: `${name} başarıyla eklendi`,
            });
            setOpen(false);
            // Reset form
            (e.target as HTMLFormElement).reset();
            setStartDate(new Date());
            setSelectedIcon("User");
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="gap-2">
                    <Plus className="size-4" />
                    Yeni Personel Ekle
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Yeni Personel Ekle</DialogTitle>
                    <DialogDescription>
                        Yeni çalışan kaydı oluşturun. İşe başlama tarihi ve maaş bilgilerini girin.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Ad Soyad</Label>
                            <Input
                                id="name"
                                name="name"
                                placeholder="Örn: Ahmet Yılmaz"
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label>İkon Seçimi</Label>
                            <IconPicker
                                value={selectedIcon}
                                onChange={setSelectedIcon}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="position">Pozisyon</Label>
                            <Input
                                id="position"
                                name="position"
                                placeholder="Örn: Muhasebe Müdürü"
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="salary">Maaş (₺)</Label>
                            <Input
                                id="salary"
                                name="salary"
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="iban">IBAN (Opsiyonel)</Label>
                            <Input
                                id="iban"
                                name="iban"
                                placeholder="TR00 0000 0000 0000 0000 0000 00"
                                maxLength={32}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="startDate">İşe Başlama Tarihi</Label>
                            <DatePickerWheel
                                value={startDate}
                                onChange={(d) => d && setStartDate(d)}
                                placeholder="Tarih seçin"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            İptal
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Ekleniyor..." : "Personel Ekle"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

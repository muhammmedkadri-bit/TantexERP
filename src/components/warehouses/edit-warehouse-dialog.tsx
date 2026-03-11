"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Pencil, Trash2 } from "lucide-react";
import { updateWarehouse, deleteWarehouse } from "@/lib/actions/warehouse";
import { toast } from "sonner";

interface EditWarehouseDialogProps {
    warehouse: {
        id: string;
        name: string;
        address?: string | null;
    };
    /** Sistemdeki toplam depo sayısı — silme butonunu devre dışı bırakmak için */
    totalWarehouses: number;
}

export function EditWarehouseDialog({ warehouse, totalWarehouses }: EditWarehouseDialogProps) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const isLastWarehouse = totalWarehouses <= 1;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);

        const formData = new FormData(e.currentTarget);
        const data = {
            name: formData.get("name") as string,
            address: formData.get("address") as string,
        };

        const result = await updateWarehouse(warehouse.id, data);

        if (result.error) {
            toast.error(typeof result.error === "string" ? result.error : "Bir hata oluştu");
        } else {
            toast.success("Depo başarıyla güncellendi");
            setOpen(false);
        }

        setIsLoading(false);
    };

    const handleDelete = async () => {
        if (isLastWarehouse) return; // Ekstra güvenlik
        if (!confirm(`"${warehouse.name}" deposunu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) return;

        setIsDeleting(true);
        const result = await deleteWarehouse(warehouse.id);

        if (result.error) {
            toast.error(typeof result.error === "string" ? result.error : "Silme işlemi başarısız");
        } else {
            toast.success("Depo başarıyla silindi");
            setOpen(false);
            router.push("/products/warehouses");
        }
        setIsDeleting(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Pencil className="mr-2 h-4 w-4" />
                    Düzenle
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Depoyu Düzenle</DialogTitle>
                        <DialogDescription>
                            Depo bilgilerini güncelleyin.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Depo Adı</Label>
                            <Input
                                id="name"
                                name="name"
                                defaultValue={warehouse.name}
                                placeholder="Örn: Merkez Depo"
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="address">Adres</Label>
                            <Textarea
                                id="address"
                                name="address"
                                defaultValue={warehouse.address || ""}
                                placeholder="Depo açık adresi..."
                            />
                        </div>
                    </div>
                    <DialogFooter className="flex-col sm:flex-row gap-2">
                        {/* 🛡️ ADIM 3: FRONTEND SİLME BUTONU — son depo ise disabled */}
                        <div
                            title={isLastWarehouse ? "Son kalan depo silinemez." : "Bu depoyu sil"}
                            className="mr-auto"
                        >
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isLastWarehouse || isDeleting || isLoading}
                                onClick={handleDelete}
                                className="gap-1.5"
                            >
                                <Trash2 className="h-4 w-4" />
                                {isDeleting ? "Siliniyor..." : "Depoyu Sil"}
                            </Button>
                        </div>
                        <Button type="submit" disabled={isLoading || isDeleting}>
                            {isLoading ? "Kaydediliyor..." : "Kaydet ve Güncelle"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

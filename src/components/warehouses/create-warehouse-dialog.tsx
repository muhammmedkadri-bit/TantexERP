"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { createWarehouse } from "@/lib/actions/warehouse";
import { toast } from "sonner";

export function CreateWarehouseDialog() {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);

        const formData = new FormData(e.currentTarget);
        const data = {
            name: formData.get("name") as string,
            address: formData.get("address") as string,
        };

        const result = await createWarehouse(data);

        if (result.error) {
            toast.error(typeof result.error === "string" ? result.error : "Bir hata oluştu");
        } else {
            toast.success("Depo başarıyla oluşturuldu");
            setOpen(false);
        }

        setIsLoading(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Yeni Depo Ekle
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Yeni Depo Oluştur</DialogTitle>
                        <DialogDescription>
                            Depo veya şube bilgilerini giriniz.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Depo Adı</Label>
                            <Input
                                id="name"
                                name="name"
                                placeholder="Örn: Merkez Depo"
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="address">Adres</Label>
                            <Textarea
                                id="address"
                                name="address"
                                placeholder="Depo açık adresi..."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? "Oluşturuluyor..." : "Oluştur"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

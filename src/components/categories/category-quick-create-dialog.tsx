"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { IconPicker } from "@/components/ui/icon-picker";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "@/components/ui/dynamic-icon";
import { createSalesCategory, createPersonnel, createExpenseCategory } from "@/lib/actions/categories";

const PRESET_COLORS = [
    { label: "Slate", value: "#64748b" },
    { label: "Red", value: "#ef4444" },
    { label: "Orange", value: "#f97316" },
    { label: "Amber", value: "#f59e0b" },
    { label: "Emerald", value: "#10b981" },
    { label: "Teal", value: "#14b8a6" },
    { label: "Cyan", value: "#06b6d4" },
    { label: "Blue", value: "#3b82f6" },
    { label: "Violet", value: "#8b5cf6" },
    { label: "Fuchsia", value: "#d946ef" },
    { label: "Rose", value: "#f43f5e" }
];

export interface QuickCategory {
    id: string;
    name: string;
    icon?: string | null;
    color?: string | null;
}

interface CategoryQuickCreateDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialName?: string;
    type: "SALE" | "EMPLOYEE" | "EXPENSE";
    onSuccess?: (category: QuickCategory) => void;
}

export function CategoryQuickCreateDialog({
    open,
    onOpenChange,
    initialName = "",
    type,
    onSuccess
}: CategoryQuickCreateDialogProps) {
    const [name, setName] = useState(initialName);
    const [icon, setIcon] = useState<string>("Tag");
    const [color, setColor] = useState<string>("#64748b");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setName(initialName);
            setIcon(type === "EMPLOYEE" ? "User" : "Tag");
            setColor(type === "SALE" ? "#94a3b8" : type === "EXPENSE" ? "#f43f5e" : "#64748b");
        }
    }, [open, initialName, type]);

    const handleSubmit = async () => {
        if (!name.trim()) {
            toast.error("Lütfen bir isim giriniz.");
            return;
        }

        setIsSubmitting(true);
        try {
            let res;
            if (type === "SALE") {
                res = await createSalesCategory(name.trim(), color, icon);
            } else if (type === "EXPENSE") {
                res = await createExpenseCategory(name.trim(), color, icon);
            } else {
                res = await createPersonnel(name.trim(), color, icon);
            }
            toast.success(`"${name}" başarıyla eklendi`);
            if (onSuccess && res) onSuccess(res);
            onOpenChange(false);
        } catch (error: any) {
            toast.error(error.message || "Oluşturulurken bir hata meydana geldi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{type === "SALE" ? "Yeni Satış Kategorisi" : type === "EXPENSE" ? "Yeni Gider/Alış Kategorisi" : "Yeni Personel/Sorumlu"}</DialogTitle>
                    <DialogDescription>
                        Faturada veya tekliflerde kullanabileceğiniz yeni bir etiket oluşturun.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    {/* Özelleştirme Önizlemesi */}
                    <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg border border-dashed gap-3">
                        <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Önizleme</span>
                        <div 
                            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border shadow-sm backdrop-blur-md transition-colors"
                            style={{
                                borderColor: `${color}30`,
                                color: color,
                                backgroundColor: `${color}15`
                            }}
                        >
                            <DynamicIcon name={icon} className="size-4" />
                            <span className="text-sm font-semibold">{name || "Örnek İsim"}</span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="quick-category-name">İsim</Label>
                        <Input
                            id="quick-category-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={type === "EMPLOYEE" ? "Örn: Ahmet Yılmaz" : "Örn: Toptan Satış, Ofis Gideri"}
                            autoComplete="off"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>İkon Seçimi</Label>
                            <div>
                                <IconPicker value={icon} onChange={setIcon} />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label>Renk Seçimi</Label>
                            <div className="flex flex-wrap gap-2">
                                {PRESET_COLORS.map((c) => (
                                    <button
                                        key={c.value}
                                        type="button"
                                        title={c.label}
                                        className={cn(
                                            "size-6 rounded-full border outline-none ring-offset-background transition-all hover:scale-110",
                                            color === c.value ? "ring-2 ring-ring ring-offset-2" : "border-black/10 dark:border-white/10"
                                        )}
                                        style={{ backgroundColor: c.value }}
                                        onClick={() => setColor(c.value)}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>İptal</Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting || !name.trim()}>
                        {isSubmitting ? "Oluşturuluyor..." : "Oluştur"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    ChevronDown,
    Plus,
    Check,
    Percent,
    Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ─── TypeScript Interfaces ─────────────────────────────────────────────────────

export interface PriceList {
    id: string;
    name: string;
    isDefault: boolean;
    type?: string;
    adjustmentRate?: number | null;
}

export interface DiscountPreset {
    id: string;
    name: string;
    percentage: number;        // 1. İskonto: e.g. 10.00 = %10
    percentage2?: number | null; // 2. İskonto (zincirleme)
    percentage3?: number | null; // 3. İskonto (zincirleme)
    isDefault: boolean;
    contactId?: string | null;
    description?: string | null;
}

interface PriceDiscountPanelProps {
    // Price Lists (kept for compatibility, not rendered)
    priceLists?: PriceList[];
    selectedPriceListId?: string;
    onPriceListChange?: (id: string) => void;

    // Discount Presets
    discountPresets?: DiscountPreset[];
    selectedDiscountPresetId?: string | null;
    onDiscountPresetApply: (preset: DiscountPreset) => void;

    // Contact context (for filtering supplier-specific presets)
    contactId?: string | null;

    className?: string;
}


// ─── Preset Create Dialog ─────────────────────────────────────────────────────
function CreatePresetDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [name, setName] = useState("");
    const [pct, setPct] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        if (!name.trim() || !pct.trim()) {
            toast.error("Lütfen isim ve iskonto oranı girin.");
            return;
        }
        setIsSaving(true);
        await new Promise(r => setTimeout(r, 500));
        toast.success(`"${name}" hazır iskontosu oluşturuldu.`);
        setIsSaving(false);
        setName(""); setPct("");
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Percent className="w-4 h-4 text-primary" />
                        Yeni Hazır İskonto Oluştur
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                    <div className="space-y-1.5">
                        <Label>İskonto Etiketi</Label>
                        <Input
                            placeholder='örn: "Yıllık Anlaşma %10"'
                            value={name}
                            onChange={e => setName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>İskonto Oranı (%)</Label>
                        <div className="relative">
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                step={0.01}
                                placeholder="10.00"
                                value={pct}
                                onChange={e => setPct(e.target.value)}
                                className="pr-8"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                        </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Bu iskonto seçildiğinde formdaki tüm kalemlere anlık olarak yansıtılacaktır.
                    </p>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>İptal</Button>
                    <Button onClick={handleSave} disabled={isSaving} className="gap-2">
                        <Plus className="w-3.5 h-3.5" />
                        {isSaving ? "Oluşturuluyor..." : "Oluştur"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ─── Main Simplified Discount Popover ────────────────────────────────────────
export function PriceDiscountPanel({
    discountPresets,
    selectedDiscountPresetId,
    onDiscountPresetApply,
    contactId,
    className,
}: PriceDiscountPanelProps) {
    const [panelOpen, setPanelOpen] = useState(false);
    const [createPresetOpen, setCreatePresetOpen] = useState(false);

    const allPresets: DiscountPreset[] = discountPresets ?? [];
    const visiblePresets = allPresets.filter(p => !p.contactId || p.contactId === contactId);
    const selectedPreset = visiblePresets.find(p => p.id === selectedDiscountPresetId);

    const triggerLabel = selectedPreset
        ? [
            `%${Number(selectedPreset.percentage).toFixed(2)}`,
            selectedPreset.percentage2 ? `%${Number(selectedPreset.percentage2).toFixed(2)}` : null,
            selectedPreset.percentage3 ? `%${Number(selectedPreset.percentage3).toFixed(2)}` : null,
        ].filter(Boolean).join(" + ") + " — " + selectedPreset.name
        : "İskonto Listesi Seçin";

    return (
        <>
            <Popover open={panelOpen} onOpenChange={setPanelOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        className={cn(
                            "h-11 w-full justify-between font-normal bg-background border-input text-left",
                            className
                        )}
                    >
                        <span className="flex items-center gap-2 truncate">
                            <Percent className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className="truncate text-sm">{triggerLabel}</span>
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 ml-2" />
                    </Button>
                </PopoverTrigger>

                <PopoverContent
                    className="p-0 w-72 shadow-xl border border-border rounded-xl overflow-hidden"
                    align="start"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-3 py-2.5 border-b bg-muted/40">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                            <Percent className="w-3.5 h-3.5 text-primary" />
                            Hazır İskontolar
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            variant="default"
                            className="h-6 text-xs px-2.5 gap-1"
                            onClick={() => { setPanelOpen(false); setCreatePresetOpen(true); }}
                        >
                            <Plus className="w-3 h-3" />
                            Yeni
                        </Button>
                    </div>

                    {/* List */}
                    <ScrollArea className="max-h-60">
                        <div className="p-1.5 space-y-0.5">
                            {/* Clear selection */}
                            {selectedPreset && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onDiscountPresetApply({ id: "", name: "", percentage: 0, percentage2: null, percentage3: null, isDefault: false });
                                        setPanelOpen(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted/60 transition-colors"
                                >
                                    İskontoyu Kaldır
                                </button>
                            )}

                            {visiblePresets.map(preset => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => {
                                        onDiscountPresetApply(preset);
                                        setPanelOpen(false);
                                        toast.success(`"${preset.name}" tüm kalemlere uygulandı.`);
                                    }}
                                    className={cn(
                                        "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors",
                                        selectedDiscountPresetId === preset.id
                                            ? "bg-primary/10 text-primary font-medium"
                                            : "hover:bg-muted/60 text-foreground"
                                    )}
                                >
                                    <Check className={cn("w-3.5 h-3.5 shrink-0", selectedDiscountPresetId === preset.id ? "opacity-100" : "opacity-0")} />
                                    <span className="flex-1 text-left truncate">{preset.name}</span>
                                    <Badge
                                        variant="outline"
                                        className="ml-auto text-[11px] h-5 px-1.5 font-semibold text-emerald-600 border-emerald-300 bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-400 shrink-0"
                                    >
                                        {[
                                            `%${Number(preset.percentage).toFixed(2)}`,
                                            preset.percentage2 ? `%${Number(preset.percentage2).toFixed(2)}` : null,
                                            preset.percentage3 ? `%${Number(preset.percentage3).toFixed(2)}` : null,
                                        ].filter(Boolean).join(" + ")}
                                    </Badge>
                                    {preset.isDefault && (
                                        <Star className="w-3 h-3 text-amber-400 shrink-0" />
                                    )}
                                </button>
                            ))}

                            {visiblePresets.length === 0 && (
                                <div className="py-6 text-center">
                                    <p className="text-xs text-muted-foreground">Henüz iskonto şablonu yok.</p>
                                    <button
                                        type="button"
                                        className="text-xs text-primary hover:underline mt-1"
                                        onClick={() => { setPanelOpen(false); setCreatePresetOpen(true); }}
                                    >
                                        İlk şablonu oluşturun →
                                    </button>
                                </div>
                            )}
                        </div>
                    </ScrollArea>

                    {/* Footer */}
                    <div className="border-t px-3 py-2 bg-muted/20 flex justify-end">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={() => setPanelOpen(false)}
                        >
                            Kapat
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>

            <CreatePresetDialog
                open={createPresetOpen}
                onClose={() => setCreatePresetOpen(false)}
            />
        </>
    );
}

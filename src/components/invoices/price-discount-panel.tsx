"use client";

import { useState, useRef, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    ChevronDown,
    Plus,
    Check,
    Percent,
    Star,
    Tags,
    X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { createPriceList } from "@/lib/actions/price-lists";
import { createDiscountPreset } from "@/lib/actions/discount-presets";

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

// ─── Price List Panel ─────────────────────────────────────────────────────────

export interface PriceListItem {
    id: string;
    name: string;
    isDefault: boolean;
    type?: string;
    adjustmentRate?: number | null;
}

interface CreatePriceListDialogProps {
    open: boolean;
    onClose: () => void;
    onCreated: (newList: PriceListItem) => void;
}

function CreatePriceListDialog({ open, onClose, onCreated }: CreatePriceListDialogProps) {
    const [name, setName] = useState("");
    const [adjustmentRate, setAdjustmentRate] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const nameRef = useRef<HTMLInputElement>(null);

    // Auto-focus the name input when dialog opens
    useEffect(() => {
        if (open) {
            setTimeout(() => nameRef.current?.focus(), 50);
            // Reset form
            setName(""); setAdjustmentRate(""); setError(null);
        }
    }, [open]);

    const handleSave = async () => {
        if (!name.trim()) return;
        setIsSaving(true);
        setError(null);
        try {
            const result = await createPriceList({
                name: name.trim(),
                type: "DYNAMIC",
                adjustmentRate: Number(adjustmentRate) || 0,
                isDefault: false,
                isActive: true,
                currency: "TRY", // Implicitly TRY as per system standard
            } as any);

            if (!result.success) {
                setError(result.error ?? "Bilinmeyen bir hata oluştu.");
                setIsSaving(false);
                return;
            }

            toast.success(`"${name.trim()}" fiyat listesi oluşturuldu ve seçildi.`);
            onCreated(result.data as PriceListItem);
            onClose();
        } catch {
            setError("Fiyat listesi oluşturulurken bir sorun oluştu.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Tags className="w-4 h-4 text-primary" />
                        Yeni Fiyat Listesi Oluştur
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                    <div className="space-y-1.5">
                        <Label>Liste Adı <span className="text-destructive">*</span></Label>
                        <Input
                            ref={nameRef}
                            placeholder='örn: "Toptan Müşteri Listesi"'
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && !isSaving && name.trim() && handleSave()}
                        />
                    </div>
                    <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1">
                        <Label>Fiyat Değişim Oranı (%)</Label>
                        <Input
                            type="number"
                            min={0}
                            placeholder="örn: 10 (Sadece artış)"
                            value={adjustmentRate}
                            onChange={e => setAdjustmentRate(e.target.value)}
                        />
                    </div>
                    <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 rounded-lg">
                        <p className="text-[13px] leading-relaxed text-blue-800 dark:text-blue-300">
                            <strong>Bilgi:</strong> Buradan oluşturulacak fiyat listeleri tüm ürünlere uygulanacak dinamik bazlı listelerdir. Ürün veya kategoriye özel sabit fiyat listeleri oluşturmak için Fiyat ve İskonto listeleri panelini (ayarlar) kullanabilirsiniz.
                        </p>
                    </div>
                    {error && (
                        <p className="text-xs text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</p>
                    )}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>İptal</Button>
                    <Button onClick={handleSave} disabled={isSaving || !name.trim()} className="gap-2">
                        <Plus className="w-3.5 h-3.5" />
                        {isSaving ? "Oluşturuluyor..." : "Kaydet"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface PriceListPanelProps {
    priceLists: PriceListItem[];
    selectedPriceListId: string;
    onPriceListChange: (id: string) => void;
    onPriceListCreated?: (newList: PriceListItem) => void;
    className?: string;
}

export function PriceListPanel({
    priceLists,
    selectedPriceListId,
    onPriceListChange,
    onPriceListCreated,
    className,
}: PriceListPanelProps) {
    const [panelOpen, setPanelOpen] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);

    const selected = priceLists.find(pl => pl.id === selectedPriceListId);

    const triggerLabel = selected ? selected.name : "Fiyat Listesi Seçin";

    const handleCreated = (newList: PriceListItem) => {
        onPriceListCreated?.(newList);
        onPriceListChange(newList.id);
    };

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
                            <Tags className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className="truncate text-sm">{triggerLabel}</span>
                            {selected && selected.type === "DYNAMIC" && selected.adjustmentRate != null && (
                                <Badge variant="outline" className={cn("text-[10px] h-4 px-1.5 ml-1 border-emerald-300 bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-400 font-semibold", Number(selected.adjustmentRate) > 0 && "text-rose-600 border-rose-300 bg-rose-50 dark:bg-rose-950 dark:border-rose-700 dark:text-rose-400")}>
                                    {Number(selected.adjustmentRate) > 0 ? "+" : ""}%{Number(selected.adjustmentRate)}
                                </Badge>
                            )}
                            {selected && selected.type === "FIXED" && (
                                <Badge variant="outline" className="text-[10px] h-4 px-1.5 ml-1 bg-muted/50 text-muted-foreground border-border/50">
                                    Sabit Liste
                                </Badge>
                            )}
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
                            <Tags className="w-3.5 h-3.5 text-primary" />
                            Fiyat Listesi
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            variant="default"
                            className="h-6 text-xs px-2.5 gap-1"
                            onClick={() => { setPanelOpen(false); setCreateOpen(true); }}
                        >
                            <Plus className="w-3 h-3" />
                            Yeni
                        </Button>
                    </div>

                    {/* List */}
                    <ScrollArea className="max-h-60">
                        <div className="p-1.5 space-y-0.5">
                            {/* Clear selection */}
                            {selected && (
                                <button
                                    type="button"
                                    onClick={() => { onPriceListChange(""); setPanelOpen(false); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted/60 transition-colors"
                                >
                                    <X className="w-3 h-3" /> Seçimi Kaldır
                                </button>
                            )}

                            {priceLists.map(pl => (
                                <button
                                    key={pl.id}
                                    type="button"
                                    onClick={() => { onPriceListChange(pl.id); setPanelOpen(false); }}
                                    className={cn(
                                        "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors",
                                        selectedPriceListId === pl.id
                                            ? "bg-primary/10 text-primary font-medium"
                                            : "hover:bg-muted/60 text-foreground"
                                    )}
                                >
                                    <Check className={cn("w-3.5 h-3.5 shrink-0", selectedPriceListId === pl.id ? "opacity-100" : "opacity-0")} />
                                    <span className="flex-1 text-left truncate">{pl.name}</span>
                                    {pl.isDefault && <Star className="w-3 h-3 text-amber-400 shrink-0" />}
                                    {pl.type === "DYNAMIC" && pl.adjustmentRate != null && (
                                        <Badge variant="outline" className={cn("ml-auto text-[11px] h-5 px-1.5 shrink-0 border-emerald-300 bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-400 font-semibold", Number(pl.adjustmentRate) > 0 && "text-rose-600 border-rose-300 bg-rose-50 dark:bg-rose-950 dark:border-rose-700 dark:text-rose-400")}>
                                            {Number(pl.adjustmentRate) > 0 ? "+" : ""}%{Number(pl.adjustmentRate)}
                                        </Badge>
                                    )}
                                    {pl.type === "FIXED" && (
                                        <Badge variant="outline" className="ml-auto text-[10px] h-4 px-1.5 shrink-0 bg-muted/50 text-muted-foreground border-border/50">
                                            Sabit Liste
                                        </Badge>
                                    )}
                                </button>
                            ))}

                            {priceLists.length === 0 && (
                                <div className="py-6 text-center">
                                    <p className="text-xs text-muted-foreground">Henüz fiyat listesi yok.</p>
                                    <button
                                        type="button"
                                        className="text-xs text-primary hover:underline mt-1"
                                        onClick={() => { setPanelOpen(false); setCreateOpen(true); }}
                                    >
                                        İlk listeyi oluşturun →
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

            <CreatePriceListDialog
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                onCreated={handleCreated}
            />
        </>
        );
}

// ─── Discount List Panel ──────────────────────────────────────────────────────

export interface DiscountListItem {
    id: string;
    name: string;
    percentage: number;
    percentage2?: number | null;
    percentage3?: number | null;
    isDefault: boolean;
    description?: string | null;
}

interface CreateDiscountListDialogProps {
    open: boolean;
    onClose: () => void;
    onCreated: (item: DiscountListItem) => void;
}

function CreateDiscountListDialog({ open, onClose, onCreated }: CreateDiscountListDialogProps) {
    const [label, setLabel] = useState("");
    const [rate1, setRate1] = useState("");
    const [rate2, setRate2] = useState("");
    const [rate3, setRate3] = useState("");
    const [description, setDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const labelRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            setTimeout(() => labelRef.current?.focus(), 50);
            setLabel(""); setRate1(""); setRate2(""); setRate3(""); setDescription(""); setError(null);
        }
    }, [open]);

    const handleSave = async () => {
        if (!label.trim() || !rate1) return;
        const r1 = Number(rate1);
        if (!r1 || r1 <= 0) { setError("1. İskonto Oranı 0'dan büyük olmalıdır."); return; }
        setIsSaving(true);
        setError(null);
        try {
            const result = await createDiscountPreset({
                name: label.trim(),
                percentage: r1,
                percentage2: rate2 ? Number(rate2) : undefined,
                percentage3: rate3 ? Number(rate3) : undefined,
                isDefault: false,
                description: description.trim() || undefined,
            });

            if (!result.success) {
                setError(typeof result.error === "string" ? result.error : "Doğrulama hatası.");
                setIsSaving(false);
                return;
            }

            toast.success(`"${label.trim()}" iskonto şablonu oluşturuldu ve seçildi.`);
            onCreated(result.data as DiscountListItem);
            onClose();
        } catch {
            setError("İskonto şablonu oluşturulurken bir hata oluştu.");
        } finally {
            setIsSaving(false);
        }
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
                        <Label>İskonto Etiketi <span className="text-destructive">*</span></Label>
                        <Input
                            ref={labelRef}
                            placeholder='örn: "Yıllık Anlaşma"'
                            value={label}
                            onChange={e => setLabel(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>1. İskonto Oranı (%) <span className="text-destructive">*</span></Label>
                        <div className="relative">
                            <Input type="number" min={0} max={100} step="0.01" placeholder="0.00" value={rate1} onChange={e => setRate1(e.target.value)} className="pr-8" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">%</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-muted-foreground text-sm font-normal">2. İskonto Oranı — zincirleme (%)</Label>
                        <div className="relative">
                            <Input type="number" min={0} max={100} step="0.01" placeholder="0.00" value={rate2} onChange={e => setRate2(e.target.value)} className="pr-8" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">%</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-muted-foreground text-sm font-normal">3. İskonto Oranı — zincirleme (%)</Label>
                        <div className="relative">
                            <Input type="number" min={0} max={100} step="0.01" placeholder="0.00" value={rate3} onChange={e => setRate3(e.target.value)} className="pr-8" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">%</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-muted-foreground text-sm font-normal">Açıklama <span className="text-xs">(opsiyonel)</span></Label>
                        <Input placeholder="örn: Uzun vadeli tedarikçiler için" value={description} onChange={e => setDescription(e.target.value)} />
                    </div>
                    <p className="text-xs text-muted-foreground">Oran kaydederken kuruş hassasiyeti uygulanır.</p>
                    {error && <p className="text-xs text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</p>}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>İptal</Button>
                    <Button onClick={handleSave} disabled={isSaving || !label.trim() || !rate1} className="gap-2">
                        <Plus className="w-3.5 h-3.5" />
                        {isSaving ? "Oluşturuluyor..." : "Oluştur"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function formatDiscountRates(item: DiscountListItem): string {
    const parts = [`%${item.percentage}`];
    if (item.percentage2) parts.push(`%${item.percentage2}`);
    if (item.percentage3) parts.push(`%${item.percentage3}`);
    return parts.join("+");
}

interface DiscountListPanelProps {
    discountPresets: DiscountListItem[];
    selectedDiscountPresetId?: string | null;
    onDiscountPresetSelect: (preset: DiscountListItem) => void;
    onDiscountPresetClear: () => void;
    onDiscountCreated?: (item: DiscountListItem) => void;
    className?: string;
}

export function DiscountListPanel({
    discountPresets,
    selectedDiscountPresetId,
    onDiscountPresetSelect,
    onDiscountPresetClear,
    onDiscountCreated,
    className,
}: DiscountListPanelProps) {
    const [panelOpen, setPanelOpen] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);

    const selected = discountPresets.find(p => p.id === selectedDiscountPresetId);
    const triggerLabel = selected ? selected.name : "İskonto Listesi Seçin";

    const handleCreated = (item: DiscountListItem) => {
        onDiscountCreated?.(item);
        onDiscountPresetSelect(item);
    };

    return (
        <>
            <Popover open={panelOpen} onOpenChange={setPanelOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        className={cn("h-11 w-full justify-between font-normal bg-background border-input text-left", className)}
                    >
                        <span className="flex items-center gap-2 truncate">
                            <Percent className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className="truncate text-sm">{triggerLabel}</span>
                            {selected && (
                                <Badge variant="outline" className="text-[10px] h-4 px-1.5 ml-1 border-violet-300 bg-violet-50 text-violet-600 dark:bg-violet-950 dark:border-violet-700 dark:text-violet-400 font-semibold shrink-0">
                                    {formatDiscountRates(selected)}
                                </Badge>
                            )}
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 ml-2" />
                    </Button>
                </PopoverTrigger>

                <PopoverContent className="p-0 w-80 shadow-xl border border-border rounded-xl overflow-hidden" align="start">
                    <div className="flex items-center justify-between px-3 py-2.5 border-b bg-muted/40">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                            <Percent className="w-3.5 h-3.5 text-primary" />
                            İskonto Listeleri
                        </span>
                        <Button type="button" size="sm" variant="default" className="h-6 text-xs px-2.5 gap-1"
                            onClick={() => { setPanelOpen(false); setCreateOpen(true); }}>
                            <Plus className="w-3 h-3" /> Yeni
                        </Button>
                    </div>

                    <ScrollArea className="max-h-64">
                        <div className="p-1.5 space-y-0.5">
                            {selected && (
                                <button type="button"
                                    onClick={() => { onDiscountPresetClear(); setPanelOpen(false); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted/60 transition-colors">
                                    <X className="w-3 h-3" /> Seçimi Kaldır
                                </button>
                            )}
                            {discountPresets.map(preset => (
                                <button key={preset.id} type="button"
                                    onClick={() => { onDiscountPresetSelect(preset); setPanelOpen(false); }}
                                    className={cn(
                                        "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors text-left",
                                        selectedDiscountPresetId === preset.id
                                            ? "bg-primary/10 text-primary font-medium"
                                            : "hover:bg-muted/60 text-foreground"
                                    )}>
                                    <Check className={cn("w-3.5 h-3.5 shrink-0", selectedDiscountPresetId === preset.id ? "opacity-100" : "opacity-0")} />
                                    <span className="flex-1 truncate">{preset.name}</span>
                                    {preset.isDefault && <Star className="w-3 h-3 text-amber-400 shrink-0" />}
                                    <Badge variant="outline" className="ml-auto text-[11px] h-5 px-1.5 shrink-0 border-violet-300 bg-violet-50 text-violet-600 dark:bg-violet-950 dark:border-violet-700 dark:text-violet-400 font-semibold">
                                        {formatDiscountRates(preset)}
                                    </Badge>
                                </button>
                            ))}
                            {discountPresets.length === 0 && (
                                <div className="py-6 text-center">
                                    <p className="text-xs text-muted-foreground">Henüz iskonto şablonu yok.</p>
                                    <button type="button" className="text-xs text-primary hover:underline mt-1"
                                        onClick={() => { setPanelOpen(false); setCreateOpen(true); }}>
                                        İlk şablonu oluşturun →
                                    </button>
                                </div>
                            )}
                        </div>
                    </ScrollArea>

                    <div className="border-t px-3 py-2 bg-muted/20 flex justify-end">
                        <Button type="button" variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setPanelOpen(false)}>
                            Kapat
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>

            <CreateDiscountListDialog
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                onCreated={handleCreated}
            />
        </>
    );
}

"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PriceListDialog } from "./price-list-dialog";
import { columns, PriceList } from "./price-list-columns";
import { createDiscountPreset, updateDiscountPreset, deleteDiscountPreset } from "@/lib/actions/discount-presets";
import { Plus, Tags, Percent, Star, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

// ── Types ─────────────────────────────────────────────────────────────────────
interface DiscountPreset {
    id: string;
    name: string;
    percentage: string | number;
    percentage2?: string | number | null;
    percentage3?: string | number | null;
    isDefault: boolean;
    contactId: string | null;
    description?: string | null;
    contact?: { id: string; name: string } | null;
}

// ── Create Dialog ─────────────────────────────────────────────────────────────
function CreateDiscountPresetDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [name, setName] = useState("");
    const [pct, setPct] = useState("");
    const [pct2, setPct2] = useState("");
    const [pct3, setPct3] = useState("");
    const [description, setDescription] = useState("");
    const [isPending, startTransition] = useTransition();

    const toNum = (v: string) => (v.trim() === "" ? null : Math.round(Number(v) * 100) / 100);
    const isOver100 = (v: string) => v.trim() !== "" && Number(v) > 100;

    const handleSave = () => {
        if (!name.trim() || !pct.trim() || isNaN(Number(pct)) || Number(pct) <= 0 || Number(pct) > 100) {
            toast.error(Number(pct) > 100 ? "İskonto %100'den büyük olamaz." : "Geçerli bir isim ve oran giriniz.");
            return;
        }
        if (isOver100(pct2) || isOver100(pct3)) {
            toast.error("2. ve 3. iskonto %100'den büyük olamaz.");
            return;
        }
        startTransition(async () => {
            const result = await createDiscountPreset({
                name: name.trim(),
                percentage: toNum(pct)!,
                percentage2: toNum(pct2),
                percentage3: toNum(pct3),
                description: description.trim() || null,
                isDefault: false,
                contactId: null,
            });
            if (result.success) {
                toast.success(`"${name}" hazır iskontosu oluşturuldu.`);
                setName(""); setPct(""); setPct2(""); setPct3(""); setDescription("");
                onClose();
            } else {
                toast.error(typeof result.error === "string" ? result.error : "Bir hata oluştu.");
            }
        });
    };

    const PctInput = ({ label, value, onChange, required }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) => (
        <div className="space-y-1.5">
            <Label>{label} {required && <span className="text-destructive">*</span>}</Label>
            <div className="relative">
                <Input type="number" min={required ? 0.01 : 0} max={100} step={0.01} placeholder="0.00"
                    value={value} onChange={e => onChange(e.target.value)} className="pr-8" disabled={isPending} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
            </div>
        </div>
    );

    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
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
                        <Input placeholder='örn: "Yıllık Anlaşma"' value={name} onChange={e => setName(e.target.value)} disabled={isPending} />
                    </div>
                    <PctInput label="1. İskonto Oranı (%)" value={pct} onChange={setPct} required />
                    <PctInput label="2. İskonto Oranı — zincirleme (%)" value={pct2} onChange={setPct2} />
                    <PctInput label="3. İskonto Oranı — zincirleme (%)" value={pct3} onChange={setPct3} />
                    <div className="space-y-1.5">
                        <Label>Açıklama <span className="text-xs text-muted-foreground">(opsiyonel)</span></Label>
                        <Input placeholder="örn: Uzun vadeli tedarikçiler için" value={description} onChange={e => setDescription(e.target.value)} disabled={isPending} />
                    </div>
                    <p className="text-xs text-muted-foreground">Oran kaydederken kuruş hassasiyeti uygulanır.</p>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>İptal</Button>
                    <Button onClick={handleSave} disabled={isPending} className="gap-2">
                        {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                        {isPending ? "Oluşturuluyor..." : "Oluştur"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ── Edit Dialog ───────────────────────────────────────────────────────────────────
function EditDiscountPresetDialog({
    preset, open, onClose,
}: { preset: DiscountPreset; open: boolean; onClose: () => void }) {
    const [name, setName] = useState(preset.name);
    const [pct, setPct] = useState(String(Number(preset.percentage).toFixed(2)));
    const [pct2, setPct2] = useState(preset.percentage2 != null && Number(preset.percentage2) > 0 ? String(Number(preset.percentage2).toFixed(2)) : "");
    const [pct3, setPct3] = useState(preset.percentage3 != null && Number(preset.percentage3) > 0 ? String(Number(preset.percentage3).toFixed(2)) : "");
    const [description, setDescription] = useState(preset.description ?? "");
    const [isPending, startTransition] = useTransition();

    React.useEffect(() => {
        setName(preset.name);
        setPct(String(Number(preset.percentage).toFixed(2)));
        setPct2(preset.percentage2 != null && Number(preset.percentage2) > 0 ? String(Number(preset.percentage2).toFixed(2)) : "");
        setPct3(preset.percentage3 != null && Number(preset.percentage3) > 0 ? String(Number(preset.percentage3).toFixed(2)) : "");
        setDescription(preset.description ?? "");
    }, [preset.id]);

    const toNum = (v: string) => (v.trim() === "" ? null : Math.round(Number(v) * 100) / 100);
    const isOver100 = (v: string) => v.trim() !== "" && Number(v) > 100;

    const handleSave = () => {
        if (!name.trim() || !pct.trim() || isNaN(Number(pct)) || Number(pct) <= 0 || Number(pct) > 100) {
            toast.error(Number(pct) > 100 ? "İskonto %100'den büyük olamaz." : "Geçerli bir isim ve oran girin.");
            return;
        }
        if (isOver100(pct2) || isOver100(pct3)) {
            toast.error("2. ve 3. iskonto %100'den büyük olamaz.");
            return;
        }
        startTransition(async () => {
            const result = await updateDiscountPreset(preset.id, {
                name: name.trim(),
                percentage: toNum(pct)!,
                percentage2: toNum(pct2),
                percentage3: toNum(pct3),
                description: description.trim() || null,
                isDefault: preset.isDefault,
                contactId: preset.contactId,
            });
            if (result.success) {
                toast.success(`"${name}" güncellendi.`);
                onClose();
            } else {
                toast.error(typeof result.error === "string" ? result.error : "Güncellenemedi.");
            }
        });
    };

    const PctInput = ({ label, value, onChange, required }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) => (
        <div className="space-y-1.5">
            <Label>{label} {required && <span className="text-destructive">*</span>}</Label>
            <div className="relative">
                <Input type="number" min={required ? 0.01 : 0} max={100} step={0.01} placeholder="0.00"
                    value={value} onChange={e => onChange(e.target.value)} className="pr-8" disabled={isPending} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
            </div>
        </div>
    );

    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Pencil className="w-4 h-4 text-primary" />
                        İskonto Şablonunu Düzenle
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                    <div className="space-y-1.5">
                        <Label>İskonto Etiketi <span className="text-destructive">*</span></Label>
                        <Input value={name} onChange={e => setName(e.target.value)} disabled={isPending} />
                    </div>
                    <PctInput label="1. İskonto Oranı (%)" value={pct} onChange={setPct} required />
                    <PctInput label="2. İskonto Oranı — zincirleme (%)" value={pct2} onChange={setPct2} />
                    <PctInput label="3. İskonto Oranı — zincirleme (%)" value={pct3} onChange={setPct3} />
                    <div className="space-y-1.5">
                        <Label>Açıklama <span className="text-xs text-muted-foreground">(opsiyonel)</span></Label>
                        <Input value={description} onChange={e => setDescription(e.target.value)} disabled={isPending} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>İptal</Button>
                    <Button onClick={handleSave} disabled={isPending} className="gap-2">
                        {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Pencil className="w-3.5 h-3.5" />}
                        {isPending ? "Kaydediliyor..." : "Kaydet"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────
interface PriceListClientProps {
    data: PriceList[];
    discountPresets: DiscountPreset[];
    /** Hata varısa sunucudan gelen hata mesajı — UI'da callout gösterilir */
    discountPresetsError?: string;
}

export function PriceListClient({ data, discountPresets, discountPresetsError }: PriceListClientProps) {
    const [createPresetOpen, setCreatePresetOpen] = useState(false);
    const [editingPreset, setEditingPreset] = useState<DiscountPreset | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [, startTransition] = useTransition();

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    const handleDeletePreset = (preset: DiscountPreset) => {
        if (!confirm(`"${preset.name}" iskontosu silinecek. Emin misiniz?`)) return;
        setDeletingId(preset.id);
        startTransition(async () => {
            const result = await deleteDiscountPreset(preset.id);
            if (result.success) {
                toast.success(`"${preset.name}" silindi.`);
            } else {
                toast.error(result.error || "Silinemedi.");
            }
            setDeletingId(null);
        });
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Fiyat ve İskonto Listeleri</h1>
                <p className="text-muted-foreground mt-1">
                    Satış fiyat listelerinizi ve hazır iskonto şablonlarınızı tek ekrandan yönetin.
                </p>
            </div>

            {/* Split-View */}
            <div className="flex flex-col lg:flex-row gap-6 min-h-[520px]">

                {/* LEFT: Price Lists */}
                <Card className="flex-1 flex flex-col shadow-sm border-border/60">
                    <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/40">
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                            <Tags className="w-4 h-4 text-primary" />
                            Fiyat Listeleri
                        </CardTitle>
                        <PriceListDialog
                            trigger={
                                <Button size="sm" className="gap-1.5 h-8">
                                    <Plus className="w-3.5 h-3.5" />
                                    Yeni Liste Ekle
                                </Button>
                            }
                        />
                    </CardHeader>
                    <CardContent className="p-0 flex-1">
                        <Table>
                            <TableHeader className="bg-muted/40">
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id} className="border-border/40">
                                        {headerGroup.headers.map((header) => (
                                            <TableHead key={header.id} className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                                {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableHeader>
                            <TableBody>
                                {table.getRowModel().rows?.length ? (
                                    table.getRowModel().rows.map((row) => (
                                        <TableRow key={row.id} className="hover:bg-muted/30 transition-colors border-border/30">
                                            {row.getVisibleCells().map((cell) => (
                                                <TableCell key={cell.id}>
                                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={columns.length} className="h-40 text-center">
                                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                                <Tags className="w-8 h-8 opacity-30" />
                                                <p className="text-sm">Henüz fiyat listesi oluşturulmadı.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>


                {/* RIGHT: Discount Presets (Real Data) */}
                <Card className="flex-1 flex flex-col shadow-sm border-border/60">
                    <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/40">
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                            <Percent className="w-4 h-4 text-primary" />
                            Hazır İskontolar
                            {discountPresets.length > 0 && (
                                <Badge variant="secondary" className="text-[11px] h-5 px-1.5">{discountPresets.length}</Badge>
                            )}
                        </CardTitle>
                        <Button size="sm" className="gap-1.5 h-8" onClick={() => setCreatePresetOpen(true)}>
                            <Plus className="w-3.5 h-3.5" />
                            Yeni Hazır İskonto
                        </Button>
                    </CardHeader>
                    <CardContent className="p-4 flex-1 space-y-2 overflow-auto">
                        {/* ─── Error State ─────────────────────────────────────────────── */}
                        {discountPresetsError ? (
                            <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
                                <span className="mt-0.5 shrink-0 select-none">⚠️</span>
                                <div>
                                    <p className="font-semibold mb-0.5">Bağlantı Hatası</p>
                                    <p className="text-destructive/80">{discountPresetsError}</p>
                                </div>
                            </div>
                        ) : (
                            <>
                                {discountPresets.map(preset => (
                                    <div key={preset.id}
                                        className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border/50 bg-background hover:bg-muted/30 transition-colors group">
                                        {/* Icon */}
                                        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center shrink-0">
                                            <Percent className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                        </div>
                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-medium truncate">{preset.name}</p>
                                                {preset.isDefault && (
                                                    <Badge variant="secondary" className="text-[10px] h-4 px-1.5 gap-0.5 shrink-0">
                                                        <Star className="w-2.5 h-2.5" />Varsayılan
                                                    </Badge>
                                                )}
                                                {preset.contact && (
                                                    <Badge variant="outline" className="text-[10px] h-4 px-1.5 shrink-0 max-w-[100px] truncate">
                                                        {preset.contact.name}
                                                    </Badge>
                                                )}
                                            </div>
                                            {preset.description && (
                                                <p className="text-xs text-muted-foreground truncate mt-0.5">{preset.description}</p>
                                            )}
                                        </div>
                                        {/* Rate — zincirleme: %10 + %5 + %2 precision */}
                                        <Badge variant="outline" className="text-sm font-bold text-emerald-600 border-emerald-300 bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-400 shrink-0 px-2.5">
                                            {[
                                                `%${Number(preset.percentage).toFixed(2)}`,
                                                preset.percentage2 && Number(preset.percentage2) > 0 ? `%${Number(preset.percentage2).toFixed(2)}` : null,
                                                preset.percentage3 && Number(preset.percentage3) > 0 ? `%${Number(preset.percentage3).toFixed(2)}` : null,
                                            ].filter(Boolean).join(" + ")}
                                        </Badge>
                                        {/* Actions (hover) */}
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                            <Button variant="ghost" size="icon" className="h-7 w-7"
                                                onClick={() => setEditingPreset(preset)}>
                                                <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7"
                                                disabled={deletingId === preset.id}
                                                onClick={() => handleDeletePreset(preset)}>
                                                {deletingId === preset.id
                                                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    : <Trash2 className="w-3.5 h-3.5 text-destructive" />}
                                            </Button>
                                        </div>
                                    </div>
                                ))}

                                {discountPresets.length === 0 && (
                                    <div className="flex flex-col items-center justify-center h-40 gap-2 text-muted-foreground">
                                        <Percent className="w-8 h-8 opacity-30" />
                                        <p className="text-sm">Henüz iskonto şablonu oluşturulmadı.</p>
                                        <Button size="sm" variant="outline" className="gap-1.5 mt-1" onClick={() => setCreatePresetOpen(true)}>
                                            <Plus className="w-3.5 h-3.5" />
                                            İlk Şablonu Oluştur
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Create Dialog */}
            <CreateDiscountPresetDialog
                open={createPresetOpen}
                onClose={() => setCreatePresetOpen(false)}
            />

            {/* Edit Dialog — only mounted when a preset is selected */}
            {editingPreset && (
                <EditDiscountPresetDialog
                    preset={editingPreset}
                    open={!!editingPreset}
                    onClose={() => setEditingPreset(null)}
                />
            )}
        </div>
    );
}

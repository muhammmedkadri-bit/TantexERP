"use client";

import { useState } from "react";
import { Hash, Eye, Info, FileText, Receipt } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface NumberingConfig {
    prefix: string;
}

function buildPreview(config: NumberingConfig): string {
    const year = new Date().getFullYear().toString();
    return `${config.prefix}${year}000001`;
}

function NumberingForm({
    config,
    onChange,
}: {
    config: NumberingConfig;
    onChange: (next: NumberingConfig) => void;
}) {
    const preview = buildPreview(config);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* --- LEFT COLUMN: Form Fields --- */}
            <div className="lg:col-span-8 flex flex-col gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Prefix SADECE BURASI KALACAK */}
                    <div className="space-y-2 lg:col-span-2">
                        <Label className="flex items-center gap-1.5 font-semibold text-sm">
                            <Hash className="size-3.5 text-primary" />
                            Belge Ön Eki (Prefix)
                        </Label>
                        <Input
                            value={config.prefix}
                            onChange={(e) =>
                                onChange({ ...config, prefix: e.target.value.toUpperCase().slice(0, 4) })
                            }
                            maxLength={4}
                            placeholder="FAT"
                            className="font-mono font-bold tracking-widest text-lg h-12 uppercase"
                        />
                        <p className="text-xs text-muted-foreground">
                            Maks. 4 karakter. Örn: <span className="font-mono font-semibold">FAT</span>, <span className="font-mono font-semibold">INV</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* --- RIGHT COLUMN: Live Preview & Info --- */}
            <div className="lg:col-span-4 space-y-4">
                <div className="p-5 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-transparent to-blue-500/5 flex flex-col items-center gap-3">
                    <div className="flex items-center gap-2 text-sm text-primary/80 font-bold mb-1">
                        <Eye className="size-4" />
                        Canlı Önizleme
                    </div>
                    <Badge
                        variant="outline"
                        className="text-lg font-mono font-bold px-4 py-2 border border-primary/40 bg-background text-primary tracking-widest rounded-lg shadow-[0_2px_10px_-3px_rgba(var(--primary),0.2)]"
                    >
                        {preview}
                    </Badge>
                    <p className="text-[11px] text-muted-foreground text-center max-w-[200px] mt-2 leading-relaxed">
                        Yeni belge oluşturulduğunda numara bu şablona göre otomatik atanacak.
                    </p>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl border border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20 text-xs text-blue-700 dark:text-blue-300">
                    <Info className="size-4 shrink-0 mt-0.5 opacity-80" />
                    <p className="leading-relaxed">
                        Sistem şu anda <strong>önizleme modundadır</strong>. Ayarları kaydetme özelliği yakında devreye alınacaktır.
                    </p>
                </div>
            </div>
        </div>
    );
}

const DEFAULT_INVOICE_CONFIG: NumberingConfig = {
    prefix: "FAT",
};

const DEFAULT_OFFER_CONFIG: NumberingConfig = {
    prefix: "TEK",
};

export default function DocumentNumberingPage() {
    const [invoiceConfig, setInvoiceConfig] = useState<NumberingConfig>(DEFAULT_INVOICE_CONFIG);
    const [offerConfig, setOfferConfig] = useState<NumberingConfig>(DEFAULT_OFFER_CONFIG);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Page Header */}
            <div className="flex items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Belge Numaralandırma</h1>
                    <p className="text-muted-foreground mt-0.5">
                        Satış faturaları ve teklif belgelerinin numara formatını özelleştirin.
                    </p>
                </div>
            </div>

            <Separator />

            {/* Tabs */}
            <Tabs defaultValue="invoices" className="space-y-6">
                <TabsList className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1 w-full max-w-md h-11">
                    <TabsTrigger value="invoices" className="flex-1 flex items-center justify-center gap-2 text-sm font-medium h-9 data-[state=active]:shadow-sm">
                        <Receipt className="size-4" />
                        Satış Faturaları
                    </TabsTrigger>
                    <TabsTrigger value="offers" className="flex-1 flex items-center justify-center gap-2 text-sm font-medium h-9 data-[state=active]:shadow-sm">
                        <FileText className="size-4" />
                        Teklifler
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="invoices">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Receipt className="size-5 text-primary" />
                                Satış Faturası Numaralandırma
                            </CardTitle>
                            <CardDescription>
                                Yeni satış faturaları oluşturulduğunda kullanılacak numara şablonu.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <NumberingForm config={invoiceConfig} onChange={setInvoiceConfig} />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="offers">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="size-5 text-primary" />
                                Teklif Numaralandırma
                            </CardTitle>
                            <CardDescription>
                                Yeni teklifler oluşturulduğunda kullanılacak numara şablonu.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <NumberingForm config={offerConfig} onChange={setOfferConfig} />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}

"use client";

import { useState } from "react";
import { Plus, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

// Mock data for demonstration
const mockReceivedChecks: {
    id: string;
    portfolioNo: string;
    dueDate: string;
    contact: string;
    amount: number;
    currency: string;
    status: string;
}[] = [];

const mockIssuedChecks: {
    id: string;
    portfolioNo: string;
    dueDate: string;
    contact: string;
    amount: number;
    currency: string;
    status: string;
}[] = [];

export default function ChecksPage() {
    const [activeTab, setActiveTab] = useState("received");

    const formatCurrency = (amount: number, currency: string) => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency
        }).format(amount);
    };

    const getStatusBadge = (status: string) => {
        const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string, className?: string }> = {
            "Bekliyor": { variant: "secondary", label: "Bekliyor" },
            "Tahsil Edildi": { variant: "outline", label: "Tahsil Edildi", className: "text-emerald-600 border-emerald-200 bg-emerald-50" },
            "Ödendi": { variant: "outline", label: "Ödendi", className: "text-emerald-600 border-emerald-200 bg-emerald-50" },
            "Karşılıksız": { variant: "destructive", label: "Karşılıksız" },
        };
        const config = variants[status] || variants["Bekliyor"];
        return <Badge variant={config.variant} className={config.className}>{config.label}</Badge>;
    };

    return (
        <div className="w-full p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Çek & Senet Yönetimi</h1>
                    <p className="text-muted-foreground mt-2">
                        Alınan ve verilen çek/senetleri takip edin, vade tarihlerini yönetin.
                    </p>
                </div>
                <Button className="shadow-sm" disabled>
                    <Plus className="mr-2 h-4 w-4" />
                    Çek Girişi
                </Button>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-2">
                    <TabsTrigger value="received">
                        Alınan Çekler ({mockReceivedChecks.length})
                    </TabsTrigger>
                    <TabsTrigger value="issued">
                        Verilen Çekler ({mockIssuedChecks.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="received" className="mt-6">
                    <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow>
                                    <TableHead>Portföy No</TableHead>
                                    <TableHead>Vade Tarihi</TableHead>
                                    <TableHead>Cari (Kimden)</TableHead>
                                    <TableHead className="text-right">Tutar</TableHead>
                                    <TableHead>Durum</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {mockReceivedChecks.map((check) => (
                                    <TableRow key={check.id} className="hover:bg-muted/30 transition-colors">
                                        <TableCell className="font-mono text-sm font-medium">{check.portfolioNo}</TableCell>
                                        <TableCell className="text-muted-foreground">{check.dueDate}</TableCell>
                                        <TableCell className="font-medium">{check.contact}</TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums">
                                            {formatCurrency(check.amount, check.currency)}
                                        </TableCell>
                                        <TableCell>{getStatusBadge(check.status)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TabsContent>

                <TabsContent value="issued" className="mt-6">
                    <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow>
                                    <TableHead>Portföy No</TableHead>
                                    <TableHead>Vade Tarihi</TableHead>
                                    <TableHead>Cari (Kime)</TableHead>
                                    <TableHead className="text-right">Tutar</TableHead>
                                    <TableHead>Durum</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {mockIssuedChecks.map((check) => (
                                    <TableRow key={check.id} className="hover:bg-muted/30 transition-colors">
                                        <TableCell className="font-mono text-sm font-medium">{check.portfolioNo}</TableCell>
                                        <TableCell className="text-muted-foreground">{check.dueDate}</TableCell>
                                        <TableCell className="font-medium">{check.contact}</TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums">
                                            {formatCurrency(check.amount, check.currency)}
                                        </TableCell>
                                        <TableCell>{getStatusBadge(check.status)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TabsContent>
            </Tabs>

            {/* Info Note */}
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 rounded-lg p-4">
                <div className="flex gap-3">
                    <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-sm">
                        <p className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Geliştirme Aşamasında</p>
                        <p className="text-blue-700 dark:text-blue-300">
                            Çek/Senet ekleme, tahsilat ve ödeme işlemleri yakında aktif hale gelecektir.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

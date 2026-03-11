"use client";

import { useState } from "react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { ArrowLeft, ArrowRightLeft, Plus, Wrench, Wallet, Building2, CreditCard, TrendingUp, TrendingDown, Copy } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

import { TransferDialog } from "./transfer-dialog";
import { TransactionDialog } from "./transaction-dialog";
import { ReconcileDialog } from "./reconcile-dialog";

interface AccountDetailClientProps {
    account: any;
    accounts: any[]; // For transfer targets
}

export function AccountDetailClient({ account, accounts }: AccountDetailClientProps) {
    const router = useRouter();
    const [isTransferOpen, setIsTransferOpen] = useState(false);
    const [isTransactionOpen, setIsTransactionOpen] = useState(false);
    const [isReconcileOpen, setIsReconcileOpen] = useState(false);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency: account.currency
        }).format(amount);
    };

    const getAccountIcon = (type: string) => {
        switch (type) {
            case "CASH": return <Wallet className="h-6 w-6 text-orange-500" />;
            case "BANK": return <Building2 className="h-6 w-6 text-blue-500" />;
            case "POS": return <CreditCard className="h-6 w-6 text-purple-500" />;
            default: return <Wallet className="h-6 w-6" />;
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("IBAN kopyalandı");
    };

    // Calculate monthly stats (simple client-side calc for demo, ideally server-side)
    const currentMonth = new Date().getMonth();
    const movements = account.financialMovements || [];

    const monthlyIncome = movements
        .filter((m: any) => m.type === "IN" && new Date(m.date).getMonth() === currentMonth)
        .reduce((acc: number, m: any) => acc + Number(m.amount), 0);

    const monthlyExpense = movements
        .filter((m: any) => m.type === "OUT" && new Date(m.date).getMonth() === currentMonth)
        .reduce((acc: number, m: any) => acc + Number(m.amount), 0);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Back Button */}
            <div>
                <Button variant="ghost" className="pl-0 hover:pl-0 hover:bg-transparent" onClick={() => router.push("/finance/cash-banks")}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Listeye Dön
                </Button>
            </div>

            {/* Header Card */}
            <Card className="border-none shadow-md bg-gradient-to-br from-white to-gray-50/50 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />

                <CardContent className="p-8">
                    <div className="flex flex-col md:flex-row justify-between gap-8 md:items-start">
                        {/* Left: Info */}
                        <div className="space-y-4 z-10">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white shadow-sm rounded-xl border">
                                    {getAccountIcon(account.type)}
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">{account.name}</h1>
                                    <p className="text-muted-foreground font-medium text-sm flex items-center gap-2">
                                        {account.type === 'BANK' ? "Banka Hesabı" : account.type === 'CASH' ? "Nakit Kasa" : "POS Hesabı"}
                                        {account.iban && (
                                            <>
                                                <span>•</span>
                                                <span
                                                    className="font-mono text-xs cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
                                                    onClick={() => copyToClipboard(account.iban!)}
                                                >
                                                    {account.iban} <Copy className="h-3 w-3" />
                                                </span>
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-6 pt-2">
                                <div className="space-y-1">
                                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Bu Ay Giriş</span>
                                    <p className="text-green-600 font-semibold flex items-center gap-1">
                                        <TrendingUp className="h-3 w-3" />
                                        +{formatCurrency(monthlyIncome)}
                                    </p>
                                </div>
                                <div className="w-px bg-border/50 h-10" />
                                <div className="space-y-1">
                                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Bu Ay Çıkış</span>
                                    <p className="text-red-600 font-semibold flex items-center gap-1">
                                        <TrendingDown className="h-3 w-3" />
                                        -{formatCurrency(monthlyExpense)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Middle: Big Balance */}
                        <div className="flex-1 flex flex-col items-center justify-center py-4 md:py-0 z-10">
                            <span className="text-sm text-muted-foreground font-medium mb-1">Güncel Bakiye</span>
                            <div className="text-5xl md:text-6xl font-extrabold tracking-tighter text-foreground tabular-nums">
                                {formatCurrency(account.balance)}
                            </div>
                            <span className="text-xs text-muted-foreground mt-2 bg-muted px-2 py-0.5 rounded-full">
                                {account.currency} Hesabı
                            </span>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex flex-row md:flex-col gap-3 md:w-48 z-10 justify-center">
                            <Button className="w-full justify-start shadow-sm" onClick={() => setIsTransactionOpen(true)}>
                                <Plus className="mr-2 h-4 w-4" />
                                Hızlı İşlem
                            </Button>
                            <Button variant="outline" className="w-full justify-start bg-white" onClick={() => setIsTransferOpen(true)}>
                                <ArrowRightLeft className="mr-2 h-4 w-4" />
                                Transfer Yap
                            </Button>
                            <Button variant="outline" className="w-full justify-start bg-white" onClick={() => setIsReconcileOpen(true)}>
                                <Wrench className="mr-2 h-4 w-4" />
                                Bakiye Düzelt
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* History Table */}
            <div className="space-y-4">
                <h2 className="text-lg font-semibold tracking-tight">Hareket Geçmişi</h2>
                <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow>
                                <TableHead className="w-[180px]">Tarih</TableHead>
                                <TableHead>Açıklama / Tip</TableHead>
                                <TableHead>Tutar</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {movements.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-32 text-center text-muted-foreground">
                                        Henüz işlem hareketi yok.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                movements.map((mov: any) => (
                                    <TableRow key={mov.id} className="hover:bg-muted/30 transition-colors">
                                        <TableCell className="font-medium text-muted-foreground">
                                            {(() => {
                                                try {
                                                    const date = new Date(mov.date);
                                                    if (isNaN(date.getTime())) return "Tarih Hatalı";
                                                    return format(date, "d MMMM yyyy, HH:mm", { locale: tr });
                                                } catch (e) {
                                                    return "Tarih Hatalı";
                                                }
                                            })()}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium">{mov.description || "İşlem"}</span>
                                                <div className="flex gap-2 mt-1">
                                                    <Badge variant="outline" className="text-[10px] font-normal px-1.5 py-0 h-5">
                                                        {mov.type === "IN" ? "Giriş" : "Çıkış"}
                                                    </Badge>
                                                    {/* Category badge logic if category exists */}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-left font-bold tabular-nums text-lg">
                                            <span className={mov.type === "IN" ? "text-green-600" : "text-red-600"}>
                                                {mov.type === "IN" ? "+" : "-"}
                                                {formatCurrency(Number(mov.amount))}
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Dialogs */}
            <TransferDialog
                open={isTransferOpen}
                onOpenChange={setIsTransferOpen}
                currentAccountId={account.id}
                accounts={accounts}
            />

            <TransactionDialog
                open={isTransactionOpen}
                onOpenChange={setIsTransactionOpen}
                accountId={account.id}
            />

            <ReconcileDialog
                open={isReconcileOpen}
                onOpenChange={setIsReconcileOpen}
                accountId={account.id}
                systemBalance={account.balance}
                currency={account.currency}
            />
        </div>
    );
}

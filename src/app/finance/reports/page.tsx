"use client";

import React, { useState } from "react";
import { Calendar, TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownRight, Wallet, CreditCard, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Mock data for charts
const mockChartData: { month: string; income: number; expense: number }[] = [];

// Mock unified transactions
const mockTransactions: { id: string; date: string; type: string; description: string; source: string; amount: number; isIncome: boolean }[] = [];

export default function CashFlowReportsPage() {
    const [dateFilter, setDateFilter] = useState("this-month");

    // Calculate KPIs
    const totalIncome = mockChartData.reduce((acc, item) => acc + item.income, 0);
    const totalExpense = mockChartData.reduce((acc, item) => acc + item.expense, 0);
    const netCashFlow = totalIncome - totalExpense;

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency: 'TRY'
        }).format(amount);
    };

    const getTransactionIcon = (type: string) => {
        const icons: Record<string, React.ReactElement> = {
            SALE: <DollarSign className="h-4 w-4 text-emerald-600" />,
            CHECK: <FileText className="h-4 w-4 text-blue-600" />,
            EXPENSE: <TrendingDown className="h-4 w-4 text-rose-600" />,
            TRANSFER: <ArrowUpRight className="h-4 w-4 text-slate-600" />,
        };
        return icons[type] || icons["SALE"];
    };

    return (
        <div className="w-full p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header with Date Filter */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Nakit Akış Raporu</h1>
                    <p className="text-muted-foreground mt-2">
                        Gelir, gider ve nakit akışınızı analiz edin.
                    </p>
                </div>
                <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger className="w-[180px]">
                        <Calendar className="mr-2 h-4 w-4" />
                        <SelectValue placeholder="Dönem Seçin" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="this-month">Bu Ay</SelectItem>
                        <SelectItem value="last-month">Geçen Ay</SelectItem>
                        <SelectItem value="this-year">Bu Yıl</SelectItem>
                        <SelectItem value="custom">Özel Tarih</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                {/* Total Income */}
                <Card className="border shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-foreground">
                            Toplam Tahsilat
                        </CardTitle>
                        <div className="p-2 bg-muted rounded-lg">
                            <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight tabular-nums">
                            {formatCurrency(totalIncome)}
                        </div>
                        <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1 font-medium">
                            <ArrowUpRight className="h-3 w-3" />
                            +12.5% geçen aya göre
                        </p>
                    </CardContent>
                </Card>

                {/* Total Expense */}
                <Card className="border shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-foreground">
                            Toplam Ödeme
                        </CardTitle>
                        <div className="p-2 bg-muted rounded-lg">
                            <TrendingDown className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight tabular-nums">
                            {formatCurrency(totalExpense)}
                        </div>
                        <p className="text-xs text-rose-600 mt-2 flex items-center gap-1 font-medium">
                            <ArrowDownRight className="h-3 w-3" />
                            +8.3% geçen aya göre
                        </p>
                    </CardContent>
                </Card>

                {/* Net Cash Flow */}
                <Card className="border shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-foreground">
                            Net Nakit Akışı
                        </CardTitle>
                        <div className="p-2 bg-muted rounded-lg">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight tabular-nums">
                            {formatCurrency(netCashFlow)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Gelir - Gider Farkı
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Bar Chart */}
            <Card className="border-none shadow-md">
                <CardHeader>
                    <CardTitle className="text-lg">Gelir / Gider Grafiği</CardTitle>
                    <p className="text-sm text-muted-foreground">Aylık gelir ve gider karşılaştırması</p>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                        <BarChart data={mockChartData}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis
                                dataKey="month"
                                className="text-xs text-muted-foreground"
                            />
                            <YAxis
                                className="text-xs text-muted-foreground"
                                tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                            />
                            <Tooltip
                                formatter={((value: number) => formatCurrency(value)) as any}
                                contentStyle={{
                                    backgroundColor: 'hsl(var(--background))',
                                    border: '1px solid hsl(var(--border))',
                                    borderRadius: '8px'
                                }}
                            />
                            <Legend />
                            <Bar dataKey="income" name="Gelir" fill="#86efac" radius={[8, 8, 0, 0]} />
                            <Bar dataKey="expense" name="Gider" fill="#fca5a5" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* Unified Transaction History */}
            <div className="space-y-4">
                <h2 className="text-lg font-semibold tracking-tight">Birleşik Hareket Listesi</h2>
                <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow>
                                <TableHead className="w-[120px]">Tarih</TableHead>
                                <TableHead className="w-[80px]">Tip</TableHead>
                                <TableHead>Açıklama</TableHead>
                                <TableHead>Kaynak</TableHead>
                                <TableHead className="text-right">Tutar</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {mockTransactions.map((tx) => (
                                <TableRow key={tx.id} className="hover:bg-muted/30 transition-colors">
                                    <TableCell className="text-muted-foreground text-sm">{tx.date}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            {getTransactionIcon(tx.type)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-medium">{tx.description}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="text-xs">
                                            {tx.source}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className={`text-right font-bold tabular-nums text-base ${tx.isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {tx.isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}

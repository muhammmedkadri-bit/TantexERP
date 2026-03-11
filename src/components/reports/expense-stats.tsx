"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowDown, ArrowUp, DollarSign, TrendingUp, Wallet } from "lucide-react";

interface ExpenseStatsProps {
    data: {
        totalExpenses: number;
        topCategory: string;
        avgTransaction: number;
        momChange: number; // Keeping it in prop just in case, but displaying Avg
    };
}

export function ExpenseStats({ data }: ExpenseStatsProps) {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(amount);
    };

    return (
        <div className="grid gap-4 md:grid-cols-3">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Bu Ayki Toplam Gider</CardTitle>
                    <DollarSign className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(data.totalExpenses)}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                        Geçen aya göre
                        <span className={data.momChange > 0 ? "text-red-500 ml-1" : "text-green-500 ml-1"}>
                            {data.momChange > 0 ? '+' : ''}%{data.momChange.toFixed(1)}
                        </span>
                    </p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">En Çok Harcanan</CardTitle>
                    <Wallet className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold truncate" title={data.topCategory}>{data.topCategory}</div>
                    <p className="text-xs text-muted-foreground mt-1">Bu ayın lider gider kalemi</p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Ortalama İşlem</CardTitle>
                    <TrendingUp className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">
                        {formatCurrency(data.avgTransaction)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">İşlem başına ortalama tutar</p>
                </CardContent>
            </Card>
        </div>
    );
}

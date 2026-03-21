"use client";

import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { CheckCircle2, Wallet, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface FinancialMovement {
    id: string;
    date: Date | string;
    amount: any;
    account?: { name: string } | null;
    // other fields unused
}

interface PaymentTimelineProps {
    grandTotal: any;
    financialMovements: FinancialMovement[];
    type: "SALE" | "PURCHASE";
}

export function PaymentTimeline({ grandTotal, financialMovements, type }: PaymentTimelineProps) {
    if (!financialMovements || financialMovements.length === 0) {
        return null;
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(amount);
    };

    const isSale = type === "SALE";
    const Icon = isSale ? CheckCircle2 : Wallet;
    const title = isSale ? "Tahsilat Özeti" : "Ödeme Özeti";
    
    // Calculate running balance incrementally based on chronological movements
    let currentBalance = Number(grandTotal || 0);
    const timelineData = financialMovements.map((mov) => {
        const amt = Number(mov.amount || 0);
        currentBalance = currentBalance - amt;
        return {
            ...mov,
            balanceAfter: Math.max(0, currentBalance), // Prevent floating point slight negs
            parsedAmount: amt,
        };
    });

    const isPaidOut = Math.abs(currentBalance) <= 0.01;

    const colorThemeInfo = {
        bg: "bg-emerald-50/40 border-emerald-100",
        iconBox: "bg-emerald-100/50 text-emerald-600",
        line: "bg-emerald-200",
        dot: "bg-emerald-500 ring-emerald-100",
        amountStr: "text-emerald-700",
    };

    return (
        <Card className={cn("shadow-sm relative overflow-hidden", colorThemeInfo.bg)}>
            {/* Glassmorphic shiny exact effect */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            
            <CardHeader className="pb-3 border-b border-emerald-100/50 bg-white/40 backdrop-blur-sm">
                <CardTitle className="text-emerald-800 text-base font-semibold flex items-center">
                    <div className={cn("p-1.5 rounded-lg mr-2", colorThemeInfo.iconBox)}>
                        <Icon className="h-4 w-4" />
                    </div>
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 pb-4">
                <div className="relative pl-4">
                    {/* The continuous vertical line */}
                    <div className={cn("absolute left-[7px] top-2 bottom-2 w-[2px] rounded-full", colorThemeInfo.line)} />

                    <div className="flex flex-col gap-5">
                        {[...timelineData].reverse().map((item, index) => {
                            return (
                                <div key={item.id} className="relative z-10 pl-6 animate-in fade-in slide-in-from-left-2" style={{ animationDelay: `${index * 75}ms` }}>
                                    {/* Timeline Dot */}
                                    <div className={cn("absolute -left-[5px] top-1.5 w-[14px] h-[14px] rounded-full ring-4 flex items-center justify-center bg-white", colorThemeInfo.dot)}>
                                        <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                                    </div>

                                    {/* Content Card */}
                                    <div className="bg-white/70 backdrop-blur-md border border-emerald-100/60 p-3 rounded-xl shadow-sm hover:shadow-md hover:bg-white/90 transition-all duration-200">
                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex justify-between items-start">
                                                <span className="text-sm font-semibold text-zinc-800 leading-tight">
                                                    {isSale ? 'Tahsilat' : 'Ödeme'}
                                                </span>
                                                <span className={cn("text-sm font-bold tabular-nums", colorThemeInfo.amountStr)}>
                                                    +{formatCurrency(item.parsedAmount)}
                                                </span>
                                            </div>
                                            
                                            <div className="flex flex-col gap-1.5 mt-1 border-t border-emerald-100/50 pt-2.5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-zinc-500 flex items-center gap-1.5 font-medium">
                                                        <CalendarDays className="w-3.5 h-3.5 opacity-70" />
                                                        {format(new Date(item.date), "dd MMMM yyyy", { locale: tr })}
                                                    </span>
                                                    <span className="text-emerald-600/70 font-medium tabular-nums px-2 py-0.5 bg-emerald-50 rounded-full">
                                                        Kalan: {formatCurrency(item.balanceAfter)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center text-xs">
                                                    <span className="text-zinc-500 flex items-center gap-1.5 font-medium">
                                                        <Wallet className="w-3.5 h-3.5 opacity-70" />
                                                        {item.account?.name || "Kasa bilgisi yok"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
                
                {isPaidOut && (
                     <div className="mt-4 pt-3 flex items-center justify-center gap-2 border-t border-emerald-200/50 text-emerald-700 text-sm font-medium animate-in fade-in">
                         <CheckCircle2 className="w-4 h-4" />
                         Borç tamamen kapandı
                     </div>
                )}
            </CardContent>
        </Card>
    );
}

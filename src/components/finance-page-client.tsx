"use client";

import { useState } from "react";
import { Plus, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountCard } from "@/components/account-card";
import { AddAccountDialog } from "@/components/add-account-dialog";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";

interface FinancePageClientProps {
    initialAccounts: any[];
    initialMovements: any[];
}

export function FinancePageClient({ initialAccounts, initialMovements }: FinancePageClientProps) {
    const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const gradientColors = ["purple", "orange", "green", "blue"];

    const filteredMovements = selectedAccountId
        ? initialMovements.filter((m) => m.accountId === selectedAccountId)
        : initialMovements;

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Kasa & Bankalar</h1>
                    <p className="text-muted-foreground mt-1">Finansal hesaplarınızı yönetin</p>
                </div>
                <Button onClick={() => setIsDialogOpen(true)} size="lg" className="gap-2">
                    <Plus className="size-4" />
                    Yeni Hesap Ekle
                </Button>
            </div>

            {/* Card Slider */}
            <div className="relative">
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                    {initialAccounts.length === 0 ? (
                        <div className="w-full min-h-48 flex items-center justify-center border-2 border-dashed rounded-2xl">
                            <div className="text-center">
                                <p className="text-muted-foreground">Henüz hesap oluşturulmamış</p>
                                <Button onClick={() => setIsDialogOpen(true)} variant="link" className="mt-2">
                                    İlk hesabınızı ekleyin
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div
                                className="shrink-0 cursor-pointer"
                                onClick={() => setSelectedAccountId(null)}
                            >
                                <div className={`min-w-[320px] h-48 p-6 rounded-2xl border-2 border-dashed flex items-center justify-center ${selectedAccountId === null ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                    }`}>
                                    <p className="text-center text-muted-foreground">
                                        Tüm Hesaplar
                                    </p>
                                </div>
                            </div>
                            {initialAccounts.map((account, index) => (
                                <AccountCard
                                    key={account.id}
                                    {...account}
                                    gradient={gradientColors[index % gradientColors.length]}
                                    isSelected={selectedAccountId === account.id}
                                    onClick={() => setSelectedAccountId(account.id)}
                                />
                            ))}
                        </>
                    )}
                </div>
            </div>

            {/* Transaction History */}
            <div className="space-y-4">
                <h2 className="text-xl font-semibold">
                    {selectedAccountId
                        ? `${initialAccounts.find((a) => a.id === selectedAccountId)?.name} İşlem Geçmişi`
                        : "Tüm İşlemler"}
                </h2>

                {filteredMovements.length === 0 ? (
                    <div className="border rounded-lg p-8 text-center">
                        <p className="text-muted-foreground">Henüz işlem bulunmuyor</p>
                    </div>
                ) : (
                    <div className="border rounded-lg divide-y">
                        {filteredMovements.map((movement: any) => (
                            <div key={movement.id} className="p-4 hover:bg-muted/50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-full ${movement.type === "IN" ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                                            }`}>
                                            {movement.type === "IN" ? (
                                                <TrendingUp className="size-4" />
                                            ) : (
                                                <TrendingDown className="size-4" />
                                            )}
                                        </div>
                                        <div>
                                            <p className="font-medium">
                                                {movement.contact ? movement.contact.name : (movement.description || "Genel İşlem")}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {movement.description || "İşlem"} •{" "}
                                                {formatDistanceToNow(new Date(movement.date), {
                                                    addSuffix: true,
                                                    locale: tr,
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={`font-bold text-lg ${movement.type === "IN" ? "text-green-600" : "text-red-600"
                                            }`}>
                                            {movement.type === "IN" ? "+" : "-"}
                                            {new Intl.NumberFormat('tr-TR', {
                                                style: 'currency',
                                                currency: 'TRY',
                                            }).format(Number(movement.amount))}
                                        </p>
                                        {!selectedAccountId && (
                                            <p className="text-xs text-muted-foreground">
                                                {movement.account?.name || "Vadeli İşlem (Cari)"}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <AddAccountDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
        </div>
    );
}

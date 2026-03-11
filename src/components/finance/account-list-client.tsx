"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, MoreHorizontal, Filter, CreditCard, Wallet, Building2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { AddAccountDialog } from "@/components/add-account-dialog";
import { toast } from "sonner";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";

interface AccountListClientProps {
    initialAccounts: any[];
}

export function AccountListClient({ initialAccounts }: AccountListClientProps) {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState("ALL");
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

    // Filter Logic
    const filteredAccounts = initialAccounts.filter(account => {
        const matchesSearch =
            account.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            account.iban?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            account.currency.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesType = typeFilter === "ALL" || account.type === typeFilter;

        return matchesSearch && matchesType;
    });

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("IBAN kopyalandı");
    };

    const formatCurrency = (amount: number, currency: string) => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency: currency
        }).format(amount);
    };

    const getAccountIcon = (type: string) => {
        switch (type) {
            case "CASH": return <Wallet className="h-4 w-4 text-orange-500" />;
            case "BANK": return <Building2 className="h-4 w-4 text-blue-500" />;
            case "POS": return <CreditCard className="h-4 w-4 text-purple-500" />;
            default: return <Wallet className="h-4 w-4" />;
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case "CASH": return "Nakit Kasa";
            case "BANK": return "Banka Hesabı";
            case "POS": return "POS Hesabı";
            default: return type;
        }
    };

    return (
        <div className="space-y-6">
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex w-full sm:w-auto gap-2 items-center">
                    <div className="relative w-full sm:w-[320px]">
                        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Hesap adı veya IBAN ara..."
                            className="pl-9 h-10 w-full"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger className="w-[140px] h-10 border-dashed">
                            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
                            <SelectValue placeholder="Türü Seç" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Tümü</SelectItem>
                            <SelectItem value="CASH">Nakit</SelectItem>
                            <SelectItem value="BANK">Banka</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <Button onClick={() => setIsAddDialogOpen(true)} className="w-full sm:w-auto bg-primary text-primary-foreground shadow-sm h-10">
                    <Plus className="mr-2 h-4 w-4" />
                    Yeni Hesap Ekle
                </Button>
            </div>

            {/* Data Table */}
            <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-muted/30">
                        <TableRow>
                            <TableHead className="w-[300px]">Hesap İsmi</TableHead>
                            <TableHead>Banka / Şube</TableHead>
                            <TableHead>IBAN</TableHead>
                            <TableHead>Döviz</TableHead>
                            <TableHead className="text-right">Güncel Bakiye</TableHead>
                            <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredAccounts.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                    Hesap bulunamadı.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredAccounts.map((account) => (
                                <TableRow
                                    key={account.id}
                                    className="cursor-pointer hover:bg-muted/30 transition-colors"
                                    onClick={() => router.push(`/finance/cash-banks/${account.id}`)}
                                >
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-muted rounded-lg">
                                                {getAccountIcon(account.type)}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-foreground">{account.name}</span>
                                                <span className="text-xs text-muted-foreground">{getTypeLabel(account.type)}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-muted-foreground text-sm font-medium">
                                            {/* Bank Name Mock or field if available, usually "-" for Cash */}
                                            {account.type === 'BANK' ? (account.bankName || "-") : "-"}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        {account.iban ? (
                                            <div
                                                className="flex items-center gap-2 group"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    copyToClipboard(account.iban);
                                                }}
                                            >
                                                <code className="text-xs bg-muted px-1.5 py-0.5 rounded border font-mono text-muted-foreground group-hover:text-primary transition-colors">
                                                    {account.iban}
                                                </code>
                                                <Copy className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" />
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground text-sm">-</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="secondary" className="font-mono text-xs font-normal">
                                            {account.currency}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <span className={`text-lg font-semibold tracking-tight tabular-nums ${String(account.balance).startsWith('-') ? 'text-red-600' : 'text-foreground'}`}>
                                            {formatCurrency(account.balance, account.currency)}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    className="h-8 w-8 p-0 data-[state=open]:bg-muted"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <span className="sr-only">Menü aç</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-[160px]">
                                                <DropdownMenuLabel>İşlemler</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => router.push(`/finance/cash-banks/${account.id}`)}>
                                                    Detaya Git
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={(e) => {
                                                    e.stopPropagation();
                                                    // Edit logic to be implemented
                                                    toast.info("Düzenleme yakında eklenecek");
                                                }}>
                                                    Düzenle
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem className="text-red-600" onClick={(e) => {
                                                    e.stopPropagation();
                                                    toast.error("Silme işlemi için yönetici onayı gerekli");
                                                }}>
                                                    Sil
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <AddAccountDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} />
        </div>
    );
}

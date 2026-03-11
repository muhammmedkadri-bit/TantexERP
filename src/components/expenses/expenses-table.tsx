"use client";

import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const CATEGORY_LABELS: Record<string, string> = {
    RENT: "Kira",
    UTILITIES: "Fatura",
    SALARY: "Maaş",
    SUPPLIES: "Malzeme",
    MARKETING: "Pazarlama",
    TRANSPORT: "Ulaşım",
    MAINTENANCE: "Bakım/Onarım",
    INSURANCE: "Sigorta",
    TAX: "Vergi",
    OTHER: "Diğer",
};

interface Expense {
    id: string;
    description: string;
    amount: any;
    category: string;
    date: Date;
    account?: { name: string } | null;
}

interface ExpensesTableProps {
    expenses: Expense[];
}

export function ExpensesTable({ expenses }: ExpensesTableProps) {
    const formatCurrency = (value: any) => {
        return new Intl.NumberFormat("tr-TR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(Number(value)) + " ₺";
    };

    return (
        <div className="rounded-xl border border-border/50 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader className="bg-zinc-50/50">
                        <TableRow className="h-10 hover:bg-transparent border-b border-zinc-200">
                            <TableHead className="font-semibold text-zinc-900 text-[12px] px-4">Açıklama</TableHead>
                            <TableHead className="font-semibold text-zinc-900 text-[12px] px-4">Kategori</TableHead>
                            <TableHead className="font-semibold text-zinc-900 text-[12px] px-4 text-center">Tarih</TableHead>
                            <TableHead className="font-semibold text-zinc-900 text-[12px] px-4">Hesap</TableHead>
                            <TableHead className="font-semibold text-zinc-900 text-[12px] px-4 text-right">Tutar</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {expenses.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                                    Henüz gider eklenmemiş.
                                </TableCell>
                            </TableRow>
                        ) : (
                            expenses.map((expense) => (
                                <TableRow key={expense.id} className="h-12 hover:bg-muted/50 transition-colors">
                                    <TableCell className="px-4 font-medium text-zinc-900 text-sm">
                                        {expense.description}
                                    </TableCell>
                                    <TableCell className="px-4">
                                        <Badge variant="outline" className="h-6 px-2 py-0 text-[11px] bg-zinc-50 text-zinc-600 border-zinc-200">
                                            {CATEGORY_LABELS[expense.category] || expense.category}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="px-4 text-center text-[11px] text-muted-foreground whitespace-nowrap">
                                        {format(new Date(expense.date), "d MMM yyyy", { locale: tr })}
                                    </TableCell>
                                    <TableCell className="px-4 text-sm text-zinc-600">
                                        {expense.account?.name || "-"}
                                    </TableCell>
                                    <TableCell className="px-4 text-right font-semibold text-sm text-zinc-900">
                                        {formatCurrency(expense.amount)}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

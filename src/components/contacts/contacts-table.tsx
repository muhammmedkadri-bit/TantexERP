"use client";

import { useState } from "react";
import { ContactType } from "@prisma/client";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter } from "lucide-react";

interface Contact {
    id: string;
    name: string;
    type: ContactType;
    phone: string | null;
    email: string | null;
    currentBalance: number;
}

interface ContactsTableProps {
    contacts: Contact[];
}

export function ContactsTable({ contacts }: ContactsTableProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [typeFilter, setTypeFilter] = useState<string>("all");

    const filteredContacts = contacts.filter((contact) => {
        const matchesSearch = contact.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === "all" || contact.type === typeFilter;
        return matchesSearch && matchesType;
    });

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white/50 p-4 rounded-xl border border-border/50">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari ara..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <Filter className="size-4 text-muted-foreground hidden sm:block" />
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger className="w-full sm:w-[180px]">
                            <SelectValue placeholder="Cari Tipi" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tüm Cariler</SelectItem>
                            <SelectItem value={ContactType.CUSTOMER}>Sadece Müşteriler</SelectItem>
                            <SelectItem value={ContactType.VENDOR}>Sadece Tedarikçiler</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="rounded-xl border border-border/50 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted/50">
                            <TableRow>
                                <TableHead className="font-semibold">Ticari Ünvan</TableHead>
                                <TableHead className="font-semibold">Tipi</TableHead>
                                <TableHead className="font-semibold">Telefon</TableHead>
                                <TableHead className="font-semibold">E-posta</TableHead>
                                <TableHead className="text-right font-semibold">Bakiye</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredContacts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                                        Cari hesap bulunamadı.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredContacts.map((contact) => (
                                    <TableRow key={contact.id} className="hover:bg-muted/30 transition-colors">
                                        <TableCell className="font-medium">{contact.name}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={
                                                contact.type === ContactType.CUSTOMER
                                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            }>
                                                {contact.type === ContactType.CUSTOMER ? "Müşteri" : "Tedarikçi"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{contact.phone || "-"}</TableCell>
                                        <TableCell className="text-muted-foreground">{contact.email || "-"}</TableCell>
                                        <TableCell className={`text-right font-semibold ${contact.currentBalance > 0 ? "text-red-600" : contact.currentBalance < 0 ? "text-emerald-600" : ""}`}>
                                            <div className="flex flex-col items-end">
                                                {formatCurrency(Math.abs(Number(contact.currentBalance)))}
                                                <span className="text-[10px] text-muted-foreground ml-1">
                                                    {contact.currentBalance > 0 ? "(Borç)" : contact.currentBalance < 0 ? "(Alacak)" : ""}
                                                </span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}

"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ContactType } from "@prisma/client";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import {
    Check,
    ChevronDown,
    ChevronUp,
    ChevronsUpDown,
    Users,
    X,
    Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ContactsFilterBar } from "./contacts-filter-bar";

interface Contact {
    id: string;
    name: string;
    type: ContactType;
    phone: string | null;
    email: string | null;
    currentBalance: number;
    isActive?: boolean;
}

interface ContactsTableProps {
    contacts: Contact[];
}

// ─── SortableHeader — identical implementation to invoices-table.tsx ──────────
function SortableHeader({
    label,
    sortKey,
    sortConfig,
    onSort,
    className,
    align = "left",
}: {
    label: string | React.ReactNode;
    sortKey: string;
    sortConfig: { key: string; direction: "asc" | "desc" };
    onSort: (key: string) => void;
    className?: string;
    align?: "left" | "right" | "center";
}) {
    const isActive = sortConfig.key === sortKey;
    const Icon = isActive
        ? sortConfig.direction === "asc"
            ? ChevronUp
            : ChevronDown
        : ChevronsUpDown;

    const containerClasses =
        align === "right"
            ? "flex items-center justify-end gap-1.5"
            : align === "center"
            ? "flex items-center justify-center gap-1.5"
            : "flex items-center justify-start gap-1.5";

    // Strip text-zinc-N classes from className, same as invoices-table
    const safeClassName = className ? className.replace(/text-zinc-\d+/g, "") : "";

    return (
        <TableHead
            className={`cursor-pointer select-none group transition-colors duration-200 ${
                isActive
                    ? "text-orange-500"
                    : "text-muted-foreground hover:text-foreground"
            } ${safeClassName}`}
            onClick={() => onSort(sortKey)}
        >
            <div className={containerClasses}>
                {label}
                <Icon
                    className={`h-3.5 w-3.5 transition-opacity ${
                        isActive
                            ? "opacity-100"
                            : "opacity-30 group-hover:opacity-60"
                    }`}
                />
            </div>
        </TableHead>
    );
}

export function ContactsTable({ contacts }: ContactsTableProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [typeFilter, setTypeFilter] = useState("ALL");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    // Sorting — same initial state pattern as invoices-table
    const [sortConfig, setSortConfig] = useState<{
        key: string;
        direction: "asc" | "desc";
    }>({ key: "name", direction: "asc" });

    const handleSort = (key: string) => {
        setSortConfig((current) => ({
            key,
            direction:
                current.key === key && current.direction === "asc"
                    ? "desc"
                    : "asc",
        }));
    };

    const sortedContacts = useMemo(() => {
        const q = searchTerm.toLocaleLowerCase("tr-TR");
        const filtered = contacts.filter((c) => {
            const matchesSearch =
                !q ||
                c.name.toLocaleLowerCase("tr-TR").includes(q) ||
                (c.email ?? "").toLocaleLowerCase("tr-TR").includes(q) ||
                (c.phone ?? "").includes(q);
            const matchesType =
                typeFilter === "ALL" || c.type === typeFilter;
            return matchesSearch && matchesType;
        });

        filtered.sort((a, b) => {
            const direction = sortConfig.direction === "asc" ? 1 : -1;
            switch (sortConfig.key) {
                case "name":
                    return (
                        direction *
                        (a.name || "").localeCompare(b.name || "", "tr-TR")
                    );
                case "currentBalance":
                    return (
                        direction *
                        ((Number(a.currentBalance) || 0) -
                            (Number(b.currentBalance) || 0))
                    );
                default:
                    return 0;
            }
        });

        return filtered;
    }, [contacts, searchTerm, typeFilter, sortConfig]);

    // Checkbox logic — identical to invoices-table
    const isAllSelected =
        sortedContacts.length > 0 &&
        selectedIds.length === sortedContacts.length;

    const handleSelectAll = (checked: boolean) => {
        setSelectedIds(checked ? sortedContacts.map((c) => c.id) : []);
    };

    const toggleSelect = (id: string) => {
        setSelectedIds((prev) =>
            prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...prev, id]
        );
    };

    const formatCurrency = (value: number) => {
        const formatted = new Intl.NumberFormat("tr-TR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(Math.abs(Number(value)));
        return `${formatted} ₺`;
    };

    const getStatusBadge = (isActive?: boolean) => {
        const base =
            "h-6 px-2 py-0 text-[11px] font-medium border shadow-none shrink-0 inline-flex items-center justify-center min-w-[60px]";
        return isActive !== false ? (
            <Badge
                className={cn(
                    base,
                    "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                )}
            >
                Aktif
            </Badge>
        ) : (
            <Badge
                className={cn(
                    base,
                    "bg-zinc-100 text-zinc-500 border-zinc-200 hover:bg-zinc-100"
                )}
            >
                Pasif
            </Badge>
        );
    };

    // Bulk action bar
    const BulkActionBar = () => (
        <div className="flex items-center gap-1.5 py-1 px-1.5 bg-background/80 backdrop-blur-md border border-border/60 rounded-xl shadow-sm shadow-black/5">
            <div className="px-3 h-9 flex items-center bg-zinc-100/80 border border-zinc-200/60 rounded-lg text-sm font-medium text-zinc-700 shrink-0 gap-1.5">
                <span className="text-zinc-900 font-semibold">{selectedIds.length}</span>
                <span className="text-zinc-500 font-normal">seçili</span>
            </div>
            <div className="flex-1" />
            <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-muted-foreground hover:bg-zinc-100/80 hover:text-foreground shrink-0"
                onClick={() => setSelectedIds([])}
            >
                <X className="w-4 h-4" />
            </Button>
        </div>
    );

    return (
        <div className="space-y-3">
            {/* ─── Toolbar — identical structure to invoices-table ────────── */}
            <div className="flex items-center justify-between gap-4 h-14 min-h-[56px]">
                {/* LEFT: Bulk Actions OR Filters */}
                <div className="flex-1 min-w-0 flex items-center">
                    <AnimatePresence mode="wait" initial={false}>
                        {selectedIds.length > 0 ? (
                            <motion.div
                                key="bulk-bar"
                                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                                transition={{ duration: 0.25, ease: "easeOut" }}
                                className="w-full sticky top-4 z-50"
                            >
                                <BulkActionBar />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="filter-bar"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 6 }}
                                transition={{ duration: 0.25, ease: "easeOut" }}
                                className="w-full"
                            >
                                <ContactsFilterBar
                                    typeFilter={typeFilter}
                                    onTypeChange={setTypeFilter}
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* RIGHT: Search — identical to InvoiceSearchBar */}
                <div className="w-full sm:max-w-md shrink-0">
                    <div className="relative w-full max-w-md group">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                            <Search className="size-4 text-muted-foreground group-focus-within:text-zinc-900 transition-colors" />
                        </div>
                        <Input
                            type="text"
                            placeholder="Müşteri adı, e-posta veya telefon ara..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-10 pl-9 pr-9 text-sm border-zinc-200 focus:border-zinc-400 focus:ring-0 transition-all bg-white"
                        />
                        {searchTerm && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-1 top-1/2 -translate-y-1/2 size-7 text-muted-foreground hover:text-zinc-900"
                                onClick={() => setSearchTerm("")}
                            >
                                <X className="size-4" />
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* ─── Table — identical container styles to invoices-table ─── */}
            <div className="rounded-xl border border-border/50 bg-white overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <Table className="w-full table-fixed min-w-[900px]">
                        {/* Header — same h-10, bg-zinc-50/50, border-zinc-200 */}
                        <TableHeader className="bg-zinc-50/50">
                            <TableRow className="h-10 hover:bg-transparent border-b border-zinc-200">

                                {/* Select-all — w-[3%] matching invoices */}
                                <TableHead className="w-[3%] text-center px-3">
                                    <div className="flex justify-center items-center">
                                        <div
                                            role="checkbox"
                                            aria-checked={isAllSelected}
                                            tabIndex={0}
                                            className={cn(
                                                "size-4 rounded flex items-center justify-center cursor-pointer transition-all duration-150 border",
                                                isAllSelected
                                                    ? "bg-zinc-900 border-zinc-900 text-white shadow-sm"
                                                    : "bg-white border-zinc-300 hover:border-zinc-400 hover:bg-zinc-50"
                                            )}
                                            onClick={() =>
                                                handleSelectAll(!isAllSelected)
                                            }
                                            onKeyDown={(e) =>
                                                e.key === "Enter" &&
                                                handleSelectAll(!isAllSelected)
                                            }
                                        >
                                            {isAllSelected && (
                                                <Check className="size-2.5 stroke-[4]" />
                                            )}
                                        </div>
                                    </div>
                                </TableHead>

                                <SortableHeader
                                    label="Müşteri Adı"
                                    sortKey="name"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[29%]"
                                />

                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[22%]">
                                    E-posta
                                </TableHead>

                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 w-[16%]">
                                    Telefon No
                                </TableHead>

                                <SortableHeader
                                    label="Bakiye"
                                    sortKey="currentBalance"
                                    sortConfig={sortConfig}
                                    onSort={handleSort}
                                    align="right"
                                    className="font-semibold text-zinc-900 text-[12px] px-3 w-[18%]"
                                />

                                <TableHead className="font-semibold text-zinc-900 text-[12px] px-3 text-center w-[12%]">
                                    Durum
                                </TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {sortedContacts.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="h-64 align-middle"
                                    >
                                        <div className="flex flex-col items-center justify-center py-20 text-center">
                                            <div className="bg-muted/50 p-4 rounded-full mb-4">
                                                <Users className="w-10 h-10 text-muted-foreground" />
                                            </div>
                                            <h3 className="text-lg font-semibold text-foreground mb-1">
                                                Henüz Cari Hesap Bulunmuyor
                                            </h3>
                                            <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-6">
                                                {searchTerm
                                                    ? "Aramanızla eşleşen kayıt bulunamadı."
                                                    : "Sisteme henüz bir cari hesap eklenmemiş."}
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                sortedContacts.map((contact) => {
                                    const isSelected = selectedIds.includes(
                                        contact.id
                                    );
                                    const balance = Number(
                                        contact.currentBalance
                                    );

                                    return (
                                        <TableRow
                                            key={contact.id}
                                            // Identical row class to invoices-table
                                            className={cn(
                                                "h-12 max-h-12 hover:bg-muted/50 cursor-pointer transition-colors group",
                                                isSelected && "bg-muted/50"
                                            )}
                                        >
                                            {/* Row checkbox — w-[3%] py-1.5 px-3, size-7 rounded-md, identical to invoices */}
                                            <TableCell className="w-[3%] py-1.5 px-3">
                                                <div className="flex justify-center items-center">
                                                    <div
                                                        role="checkbox"
                                                        aria-checked={isSelected}
                                                        className={cn(
                                                            "size-7 rounded-md flex items-center justify-center cursor-pointer transition-all duration-150",
                                                            isSelected
                                                                ? "bg-orange-500 text-white shadow-sm"
                                                                : "bg-orange-50 text-orange-500 hover:bg-orange-100"
                                                        )}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleSelect(
                                                                contact.id
                                                            );
                                                        }}
                                                    >
                                                        {isSelected ? (
                                                            <Check className="size-3.5" />
                                                        ) : (
                                                            <Users className="size-3.5" />
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* Name — 2-line structure same as invoices (name + small grey badge) */}
                                            <TableCell className="py-1.5 px-3">
                                                <div className="flex flex-col justify-center leading-tight">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            href={`/contacts/${contact.id}`}
                                                            onClick={(e) =>
                                                                e.stopPropagation()
                                                            }
                                                            className="block truncate font-bold text-[15px] text-zinc-900 hover:text-primary transition-colors"
                                                            title={contact.name}
                                                        >
                                                            {contact.name}
                                                        </Link>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* E-posta */}
                                            <TableCell className="text-muted-foreground text-[13px] whitespace-nowrap py-1.5 px-3">
                                                <span
                                                    className="truncate block"
                                                    title={contact.email ?? ""}
                                                >
                                                    {contact.email || (
                                                        <span className="opacity-30">
                                                            —
                                                        </span>
                                                    )}
                                                </span>
                                            </TableCell>

                                            {/* Telefon */}
                                            <TableCell className="text-muted-foreground text-[13px] whitespace-nowrap py-1.5 px-3">
                                                {contact.phone || (
                                                    <span className="opacity-30">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>

                                            {/* Bakiye */}
                                            <TableCell className="text-right font-semibold text-sm py-1.5 px-3">
                                                {balance === 0 ? (
                                                    <span className="text-muted-foreground font-normal">
                                                        —
                                                    </span>
                                                ) : (
                                                    <div className="flex flex-col items-end leading-tight">
                                                        <span
                                                            className={
                                                                balance > 0
                                                                    ? "text-red-600"
                                                                    : "text-emerald-600"
                                                            }
                                                        >
                                                            {formatCurrency(
                                                                balance
                                                            )}
                                                        </span>
                                                        <span className="text-[10px] font-normal text-muted-foreground">
                                                            {balance > 0
                                                                ? "(Borç)"
                                                                : "(Alacak)"}
                                                        </span>
                                                    </div>
                                                )}
                                            </TableCell>

                                            {/* Durum */}
                                            <TableCell className="text-center py-1.5 px-3">
                                                {getStatusBadge(
                                                    contact.isActive
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}

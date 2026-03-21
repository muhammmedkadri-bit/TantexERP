"use client";

import { useState } from "react";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ListFilter, X } from "lucide-react";

const TYPE_OPTIONS = [
    { value: "ALL", label: "Tüm Cariler" },
    { value: "CUSTOMER", label: "Müşteriler" },
    { value: "VENDOR", label: "Tedarikçiler" },
];

interface ContactsFilterBarProps {
    typeFilter: string;
    onTypeChange: (val: string) => void;
}

export function ContactsFilterBar({
    typeFilter,
    onTypeChange,
}: ContactsFilterBarProps) {
    const [showType, setShowType] = useState(typeFilter !== "ALL");

    const handleToggleType = (checked: boolean) => {
        setShowType(checked);
        if (!checked) onTypeChange("ALL");
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            {/* Main Filter Dropdown — identical to InvoiceStatusTabs trigger */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        className="h-10 border-zinc-200 text-zinc-900 bg-background text-sm font-medium"
                    >
                        <ListFilter className="w-4 h-4 mr-2 text-muted-foreground" />
                        Filtre Ekle
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                    <DropdownMenuCheckboxItem
                        checked={showType}
                        onCheckedChange={handleToggleType}
                    >
                        Cari Tipi
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Spawned Type Filter — identical to InvoiceStatusTabs spawned filter pills */}
            {showType && (
                <div className="flex items-center animate-in zoom-in-95 duration-200 shadow-sm border border-zinc-200 rounded-md">
                    <Select value={typeFilter} onValueChange={onTypeChange}>
                        <SelectTrigger className="w-[180px] h-10 bg-background text-zinc-900 border-none rounded-r-none focus:ring-0">
                            <div className="flex items-center gap-2">
                                <ListFilter className="w-4 h-4 text-muted-foreground" />
                                <SelectValue placeholder="Cari Tipi" />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            {TYPE_OPTIONS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                    {o.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="h-6 w-[1px] bg-zinc-200" />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 border-none rounded-l-none text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleToggleType(false)}
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            )}
        </div>
    );
}

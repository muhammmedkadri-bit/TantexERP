"use client";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
    DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ListFilter, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

const STATUS_OPTIONS = [
    { value: "ALL", label: "Tümü" },
    { value: "DRAFT", label: "Taslak" },
    { value: "SENT", label: "Cevap Bekleyen" },
    { value: "ACCEPTED", label: "Onaylanan" },
    { value: "REJECTED", label: "Reddedilen" },
    { value: "CANCELLED", label: "İptal Edilen" },
    { value: "CONVERTED", label: "Faturalanan" },
    { value: "EXPIRED", label: "Süresi Geçmiş" },
];


export function OfferStatusTabs() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const currentStatus = searchParams.get("status");
    const [showStatus, setShowStatus] = useState(!!currentStatus);

    const updateParams = (updates: Record<string, string | null>) => {
        const params = new URLSearchParams(searchParams.toString());
        Object.entries(updates).forEach(([key, value]) => {
            if (value === null || value === "ALL") {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });
        router.push(`/offers?${params.toString()}`);
    };

    const handleToggleStatus = (checked: boolean) => {
        setShowStatus(checked);
        if (!checked) updateParams({ status: null });
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            {/* Main Filter Dropdown */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-10 border-zinc-200 text-zinc-900 bg-background text-sm font-medium">
                        <ListFilter className="w-4 h-4 mr-2 text-muted-foreground" />
                        Filtre Ekle
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                    <DropdownMenuCheckboxItem
                        checked={showStatus}
                        onCheckedChange={handleToggleStatus}
                    >
                        Teklif Durumu
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Spawned Status Filter */}
            {showStatus && (
                <div className="flex items-center animate-in zoom-in-95 duration-200 shadow-sm border border-zinc-200 rounded-md">
                    <Select value={currentStatus || "ALL"} onValueChange={(val: string) => updateParams({ status: val })}>
                        <SelectTrigger className="w-[180px] h-10 bg-background text-zinc-900 border-none rounded-r-none focus:ring-0">
                            <div className="flex items-center gap-2">
                                <ListFilter className="w-4 h-4 text-muted-foreground" />
                                <SelectValue placeholder="Durum Seçin" />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="h-6 w-[1px] bg-zinc-200" />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 border-none rounded-l-none text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleToggleStatus(false)}
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            )}
        </div>
    );
}

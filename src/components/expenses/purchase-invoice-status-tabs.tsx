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
    DropdownMenuSeparator,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ListFilter, Users, Tags, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { DateRange } from "react-day-picker";
import { DateRangePickerWheel } from "@/components/ui/date-range-picker-wheel";

const STATUS_OPTIONS = [
    { value: "ALL", label: "Tümü" },
    { value: "UNPAID", label: "Bekleyen" },
    { value: "PAID", label: "Ödendi" },
    { value: "PARTIAL", label: "Kısmi Ödeme" },
    { value: "OVERDUE", label: "Gecikmiş" },
];

interface Category {
    id: string;
    name: string;
    color?: string | null;
}

interface PurchaseInvoiceStatusTabsProps {
    salesCategories?: Category[];
    personnel?: Category[];
}

export function PurchaseInvoiceStatusTabs({ salesCategories = [], personnel = [] }: PurchaseInvoiceStatusTabsProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const currentStatus = searchParams.get("status");
    const currentCategory = searchParams.get("category");
    const currentPersonnel = searchParams.get("personnel");
    const currentStartDate = searchParams.get("startDate");
    const currentEndDate = searchParams.get("endDate");

    // Visibility States
    const [showStatus, setShowStatus] = useState(!!currentStatus);
    const [showDate, setShowDate] = useState(!!currentStartDate || !!currentEndDate);
    const [showCategory, setShowCategory] = useState(!!currentCategory);
    const [showPersonnel, setShowPersonnel] = useState(!!currentPersonnel);

    // Date State
    const [date, setDate] = useState<DateRange | undefined>(
        currentStartDate || currentEndDate
            ? {
                from: currentStartDate ? new Date(currentStartDate) : undefined,
                to: currentEndDate ? new Date(currentEndDate) : undefined,
            }
            : undefined
    );

    const updateParams = (updates: Record<string, string | null>) => {
        const params = new URLSearchParams(searchParams.toString());
        Object.entries(updates).forEach(([key, value]) => {
            if (value === null || value === "ALL") {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });
        router.push(`/expenses/invoices?${params.toString()}`);
    };

    // Effect to sync date picking to URL params
    useEffect(() => {
        if (showDate) {
            updateParams({
                startDate: date?.from ? date.from.toISOString() : null,
                endDate: date?.to ? date.to.toISOString() : null,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [date, showDate]);

    // Handle Toggles
    const handleToggleStatus = (checked: boolean) => {
        setShowStatus(checked);
        if (!checked) updateParams({ status: null });
    };

    const handleToggleCategory = (checked: boolean) => {
        setShowCategory(checked);
        if (!checked) updateParams({ category: null });
    };

    const handleTogglePersonnel = (checked: boolean) => {
        setShowPersonnel(checked);
        if (!checked) updateParams({ personnel: null });
    };

    const handleToggleDate = (checked: boolean) => {
        setShowDate(checked);
        if (!checked) {
            setDate(undefined);
            updateParams({ startDate: null, endDate: null });
        }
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
                    <DropdownMenuCheckboxItem checked={showStatus} onCheckedChange={handleToggleStatus}>
                        Ödeme Durumu
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem checked={showCategory} onCheckedChange={handleToggleCategory}>
                        Fatura Kategorileri
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem checked={showPersonnel} onCheckedChange={handleTogglePersonnel}>
                        Fatura Sorumlusu
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem checked={showDate} onCheckedChange={handleToggleDate}>
                        Özel Tarih Aralığı
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Spawned Status Filter */}
            {showStatus && (
                <div className="flex items-center animate-in zoom-in-95 duration-200 shadow-sm border border-zinc-200 rounded-md">
                    <Select value={currentStatus || "ALL"} onValueChange={(val) => updateParams({ status: val })}>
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
            {showCategory && (
                <div className="flex items-center animate-in zoom-in-95 duration-200 shadow-sm border border-zinc-200 rounded-md">
                    <Select value={currentCategory || "ALL"} onValueChange={(val) => updateParams({ category: val })}>
                        <SelectTrigger className="w-[180px] h-10 bg-background text-zinc-900 border-none rounded-r-none focus:ring-0">
                            <div className="flex items-center gap-2 overflow-hidden w-full">
                                <Tags className="w-4 h-4 text-muted-foreground shrink-0" />
                                <span className="truncate">
                                    <SelectValue placeholder="Kategori Seçin" />
                                </span>
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Tüm Kategoriler</SelectItem>
                            <SelectItem value="UNCATEGORIZED">Kategorisiz Faturalar</SelectItem>
                            {salesCategories.map((category) => (
                                <SelectItem key={category.id} value={category.id}>
                                    <div className="flex items-center gap-2">
                                        {category.color && (
                                            <div
                                                className="w-2 h-2 rounded-full"
                                                style={{ backgroundColor: category.color }}
                                            />
                                        )}
                                        {category.name}
                                    </div>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="h-6 w-[1px] bg-zinc-200" />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 border-none rounded-l-none text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleToggleCategory(false)}
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            )}

            {/* Spawned Personnel Filter */}
            {showPersonnel && (
                <div className="flex items-center animate-in zoom-in-95 duration-200 shadow-sm border border-zinc-200 rounded-md">
                    <Select value={currentPersonnel || "ALL"} onValueChange={(val) => updateParams({ personnel: val })}>
                        <SelectTrigger className="w-[180px] h-10 bg-background text-zinc-900 border-none rounded-r-none focus:ring-0">
                            <div className="flex items-center gap-2 overflow-hidden w-full">
                                <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                                <span className="truncate">
                                    <SelectValue placeholder="Sorumlu Seçin" />
                                </span>
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Tüm Sorumlular</SelectItem>
                            <SelectItem value="UNASSIGNED">Sorumlusu Olmayan Faturalar</SelectItem>
                            {personnel.map((person) => (
                                <SelectItem key={person.id} value={person.id}>
                                    <div className="flex items-center gap-2">
                                        {person.color && (
                                            <div
                                                className="w-2 h-2 rounded-full"
                                                style={{ backgroundColor: person.color }}
                                            />
                                        )}
                                        {person.name}
                                    </div>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="h-6 w-[1px] bg-zinc-200" />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 border-none rounded-l-none text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleTogglePersonnel(false)}
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            )}

            {/* Spawned Date Range Filter - Wrapped to match styling */}
            {showDate && (
                <div className="flex items-center animate-in zoom-in-95 duration-200">
                    <DateRangePickerWheel
                        value={date}
                        onChange={setDate}
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 ml-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shadow-sm"
                        onClick={() => handleToggleDate(false)}
                        title="Tarih Filtresini Kaldır"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            )}
        </div>
    );
}

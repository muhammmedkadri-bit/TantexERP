"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface CreatableComboboxOption {
    label: string;
    value: string;
    color?: string | null;
    icon?: string | null;
}

interface CreatableComboboxProps {
    options: CreatableComboboxOption[];
    value?: string | null;
    onChange: (value: string | null) => void;
    onCreate?: (value: string) => Promise<{ id: string, name: string, color?: string | null, icon?: string | null } | null>;
    onInterceptCreate?: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    createLabel?: string;
    emptyText?: string;
    customRender?: (option: CreatableComboboxOption) => React.ReactNode;
    customTrigger?: React.ReactNode;
}

export function CreatableCombobox({
    options,
    value,
    onChange,
    onCreate,
    onInterceptCreate,
    placeholder = "Seçiniz...",
    searchPlaceholder = "Ara...",
    createLabel = "Oluştur",
    emptyText = "Sonuç bulunamadı.",
    customRender,
    customTrigger
}: CreatableComboboxProps) {
    const [open, setOpen] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [isCreating, setIsCreating] = React.useState(false);

    // Selected item finder
    const selectedItem = React.useMemo(() => {
        return options.find((o) => o.value === value);
    }, [options, value]);

    // Exact match for the search
    const hasExactMatch = React.useMemo(() => {
        return options.some(
            (o) => o.label.toLowerCase() === searchQuery.trim().toLowerCase()
        );
    }, [options, searchQuery]);

    const handleCreate = async () => {
        if ((!onCreate && !onInterceptCreate) || !searchQuery.trim() || hasExactMatch || isCreating) return;
        
        if (onInterceptCreate) {
            onInterceptCreate(searchQuery.trim());
            setOpen(false);
            setSearchQuery("");
            return;
        }

        setIsCreating(true);
        try {
            const newItem = await onCreate!(searchQuery.trim());
            if (newItem) {
                onChange(newItem.id);
                setSearchQuery("");
                setOpen(false);
            }
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                {customTrigger ? customTrigger : (
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between h-9 px-3 text-sm font-normal border-input bg-background/50 hover:bg-background/80"
                    >
                        <div className="flex-1 truncate text-left">
                            {selectedItem ? (
                               customRender ? customRender(selectedItem) : selectedItem.label
                            ) : (
                                <span className="text-muted-foreground font-normal">{placeholder}</span>
                            )}
                        </div>
                        {isCreating ? (
                            <Loader2 className="ml-2 h-4 w-4 shrink-0 opacity-50 animate-spin" />
                        ) : (
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        )}
                    </Button>
                )}
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0" align="start">
                <Command filter={(val, search) => {
                    if (!search) return 1;
                    const label = options.find(o => o.value === val)?.label;
                    if (!label) return 0;
                    return label.toLowerCase().includes(search.toLowerCase()) ? 1 : 0;
                }}>
                    <CommandInput 
                        placeholder={searchPlaceholder} 
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                    />
                    <CommandList className="max-h-[250px] overflow-y-auto">
                        <CommandEmpty>
                            {isCreating ? (
                                <div className="py-6 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Oluşturuluyor...
                                </div>
                            ) : (
                                !hasExactMatch && searchQuery.trim() && (onCreate || onInterceptCreate) ? (
                                    <div className="p-1">
                                      <Button 
                                          variant="ghost" 
                                          className="w-full justify-start h-9 px-2 text-sm text-primary hover:text-primary hover:bg-primary/10"
                                          onClick={handleCreate}
                                      >
                                          <Plus className="mr-2 h-4 w-4" />
                                          <span className="truncate break-all">"{searchQuery}" {createLabel}</span>
                                      </Button>
                                    </div>
                                ) : (
                                    <span className="py-6 block text-center text-sm text-muted-foreground">{emptyText}</span>
                                )
                            )}
                        </CommandEmpty>
                        
                        {!isCreating && (
                            <CommandGroup>
                                    {options.map((option) => (
                                        <CommandItem
                                            key={option.value}
                                            value={option.value}
                                            onSelect={(currentValue) => {
                                                onChange(currentValue === value ? null : option.value);
                                                setOpen(false);
                                                setSearchQuery("");
                                            }}
                                            className="cursor-pointer py-1"
                                        >
                                            <div className="flex flex-1 items-center">
                                                {customRender ? customRender(option) : option.label}
                                            </div>
                                            <Check
                                                className={cn(
                                                    "h-4 w-4 shrink-0 ml-2",
                                                    value === option.value ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                        </CommandItem>
                                    ))}
                            </CommandGroup>
                        )}
                        
                        {/* Creation Button when items exist but we want to allow creating anyway if no exact match */}
                        {!isCreating && !hasExactMatch && searchQuery.trim() && (onCreate || onInterceptCreate) && options.length > 0 && options.some(o => o.label.toLowerCase().includes(searchQuery.toLowerCase())) && (
                            <>
                                <div className="h-px bg-border" />
                                <div className="p-1 fade-in">
                                    <Button 
                                        variant="ghost" 
                                        className="w-full justify-start h-9 px-2 text-sm text-primary hover:text-primary hover:bg-primary/10"
                                        onClick={handleCreate}
                                    >
                                        <Plus className="mr-2 h-4 w-4" />
                                        <span className="truncate break-all">"{searchQuery}" {createLabel}</span>
                                    </Button>
                                </div>
                            </>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

"use client";

import { useState } from "react";
import * as LucideIcons from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "./dynamic-icon";

const COMMON_ICONS = [
    "Tag", "User", "Users", "Briefcase", "Folder", "Zap", "Star", "Layout",
    "Truck", "Box", "Package", "ShoppingCart", "Wallet", "MapPin", "Calendar",
    "Clock", "FileText", "CheckCircle2", "AlertCircle", "Settings", "Home",
    "Search", "Mail", "Phone", "Globe", "CreditCard", "Database", "Layers",
    "Monitor", "Smartphone", "HardDrive", "Cpu", "Activity", "TrendUp",
];

interface IconPickerProps {
    value?: string | null;
    onChange: (value: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-[60px] h-10 p-0 flex items-center justify-center"
                >
                    <DynamicIcon name={value} className="size-5" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-2" align="start">
                <div className="grid grid-cols-6 gap-2">
                    {COMMON_ICONS.map((iconName) => (
                        <Button
                            key={iconName}
                            variant="ghost"
                            size="icon"
                            className={cn(
                                "size-9 p-0 flex items-center justify-center",
                                value === iconName && "bg-accent text-accent-foreground"
                            )}
                            onClick={() => {
                                onChange(iconName);
                                setOpen(false);
                            }}
                        >
                            <DynamicIcon name={iconName} className="size-4" />
                        </Button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}

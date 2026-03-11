"use client"

import * as React from "react"
import { format } from "date-fns"
import { tr } from "date-fns/locale"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
    value?: Date
    onChange?: (date: Date | undefined) => void
    placeholder?: string
    disabled?: boolean
    disabledDates?: (date: Date) => boolean
}

export function DatePicker({
    value,
    onChange,
    placeholder = "Tarih seçin",
    disabled = false,
    disabledDates
}: DatePickerProps) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    disabled={disabled}
                    variant={"outline"}
                    className={cn(
                        "w-full h-11 justify-start text-left font-normal transition-all duration-200",
                        "hover:bg-accent/50 hover:text-accent-foreground",
                        "border-input bg-background shadow-sm",
                        !value && "text-muted-foreground",
                        disabled && "opacity-50 cursor-not-allowed"
                    )}
                >
                    <CalendarIcon className="mr-3 h-4 w-4 opacity-70" />
                    {value ? (
                        <span className="font-medium">{format(value, "d MMMM yyyy", { locale: tr })}</span>
                    ) : (
                        <span className="font-normal">{placeholder}</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className="w-auto p-0 shadow-lg border-border"
                align="start"
                sideOffset={4}
            >
                <Calendar
                    mode="single"
                    selected={value}
                    onSelect={onChange}
                    disabled={disabledDates || ((date) => date < new Date("1900-01-01"))}
                    locale={tr}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    )
}

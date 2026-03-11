"use client"

import * as React from "react"
import { format } from "date-fns"
import { tr } from "date-fns/locale"
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { DateRange } from "react-day-picker"

interface DateRangePickerWheelProps {
    value?: DateRange
    onChange?: (range: DateRange | undefined) => void
    placeholder?: string
    disabled?: boolean
    className?: string
}

const MONTHS_TR = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
]

const DAYS_TR = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]

export function DateRangePickerWheel({
    value,
    onChange,
    placeholder = "Tarih Aralığı Seçiniz",
    disabled = false,
    className,
}: DateRangePickerWheelProps) {
    const [open, setOpen] = React.useState(false)
    const [viewMonth, setViewMonth] = React.useState(value?.from?.getMonth() ?? new Date().getMonth())
    const [viewYear, setViewYear] = React.useState(value?.from?.getFullYear() ?? new Date().getFullYear())

    // Temporary staging for the selection
    const [tempValue, setTempValue] = React.useState<DateRange | undefined>(value)

    React.useEffect(() => {
        if (open) {
            setTempValue(value)
            if (value?.from) {
                setViewMonth(value.from.getMonth())
                setViewYear(value.from.getFullYear())
            }
        }
    }, [open, value])

    const getDaysInMonth = (year: number, month: number) => {
        return new Date(year, month + 1, 0).getDate()
    }

    const getFirstDayOfMonth = (year: number, month: number) => {
        return new Date(year, month, 1).getDay()
    }

    const generateCalendarDays = () => {
        const daysInMonth = getDaysInMonth(viewYear, viewMonth)
        const firstDay = getFirstDayOfMonth(viewYear, viewMonth)
        const days: (number | null)[] = []

        for (let i = 0; i < firstDay; i++) {
            days.push(null)
        }

        for (let i = 1; i <= daysInMonth; i++) {
            days.push(i)
        }

        return days
    }

    const handleDayClick = (day: number) => {
        const selectedDate = new Date(viewYear, viewMonth, day, 12, 0, 0, 0)

        // If no from date is selected OR both are selected, start a new range
        if (!tempValue?.from || (tempValue.from && tempValue.to)) {
            setTempValue({ from: selectedDate, to: undefined })
        }
        // If from is selected but no to
        else if (tempValue.from && !tempValue.to) {
            // Check if selected date is before from date
            if (selectedDate < tempValue.from) {
                // Swap them or just set as new from date
                setTempValue({ from: selectedDate, to: tempValue.from })
                onChange?.({ from: selectedDate, to: tempValue.from })
                setOpen(false)
            } else {
                setTempValue({ from: tempValue.from, to: selectedDate })
                onChange?.({ from: tempValue.from, to: selectedDate })
                setOpen(false)
            }
        }
    }


    const handlePrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11)
            setViewYear(viewYear - 1)
        } else {
            setViewMonth(viewMonth - 1)
        }
    }

    const handleNextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0)
            setViewYear(viewYear + 1)
        } else {
            setViewMonth(viewMonth + 1)
        }
    }

    const isDateEqual = (date: Date | undefined, day: number) => {
        if (!date) return false
        return date.getDate() === day && date.getMonth() === viewMonth && date.getFullYear() === viewYear
    }

    const isSelected = (day: number) => {
        return isDateEqual(tempValue?.from, day) || isDateEqual(tempValue?.to, day)
    }

    const isInRange = (day: number) => {
        if (!tempValue?.from || !tempValue?.to) return false
        const current = new Date(viewYear, viewMonth, day, 12, 0, 0, 0)
        return current > tempValue.from && current < tempValue.to
    }

    const isToday = (day: number) => {
        const today = new Date()
        return (
            today.getDate() === day &&
            today.getMonth() === viewMonth &&
            today.getFullYear() === viewYear
        )
    }

    const calendarDays = generateCalendarDays()
    const currentYear = new Date().getFullYear()
    const years = React.useMemo(() => {
        return Array.from({ length: 21 }, (_, i) => currentYear - 10 + i)
    }, [currentYear])

    return (
        <Popover open={open} onOpenChange={setOpen} modal={true}>
            <PopoverTrigger asChild>
                <Button
                    id="date"
                    variant={"outline"}
                    disabled={disabled}
                    className={cn(
                        "w-[240px] h-10 justify-start text-left font-normal bg-background hover:bg-muted/50 transition-colors border-zinc-200",
                        !value?.from && "text-muted-foreground",
                        className
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4 text-primary/70" />
                    {value?.from ? (
                        value.to ? (
                            <span className="font-medium text-[13px]">
                                {format(value.from, "d MMM yyyy", { locale: tr })} - {format(value.to, "d MMM yyyy", { locale: tr })}
                            </span>
                        ) : (
                            <span className="font-medium text-[13px]">
                                {format(value.from, "d MMMM yyyy", { locale: tr })}
                            </span>
                        )
                    ) : (
                        <span>{placeholder}</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <div className="bg-gradient-to-br from-background via-background to-muted/20 rounded-lg border shadow-xl">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 p-3 border-b bg-muted/30">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-primary/10"
                            onClick={handlePrevMonth}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>

                        <div className="flex gap-2">
                            <Select
                                value={viewMonth.toString()}
                                onValueChange={(v) => setViewMonth(parseInt(v))}
                            >
                                <SelectTrigger className="h-8 w-[110px] text-sm font-semibold">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {MONTHS_TR.map((month, idx) => (
                                        <SelectItem key={idx} value={idx.toString()}>
                                            {month}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select
                                value={viewYear.toString()}
                                onValueChange={(v) => setViewYear(parseInt(v))}
                            >
                                <SelectTrigger className="h-8 w-[80px] text-sm font-semibold">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {years.map((year) => (
                                        <SelectItem key={year} value={year.toString()}>
                                            {year}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:bg-primary/10"
                            onClick={handleNextMonth}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Calendar Grid */}
                    <div className="p-3">
                        {/* Day Headers */}
                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {DAYS_TR.map((day) => (
                                <div
                                    key={day}
                                    className="h-8 flex items-center justify-center text-xs font-semibold text-primary/60"
                                >
                                    {day}
                                </div>
                            ))}
                        </div>

                        {/* Days Grid */}
                        <div className="grid grid-cols-7 gap-1">
                            {calendarDays.map((day, idx) => {
                                if (!day) return <div key={idx} className="h-8 w-full" />

                                const selected = isSelected(day)
                                const inRange = isInRange(day)
                                const today = isToday(day)

                                return (
                                    <div key={idx} className="relative">
                                        {/* Background highlight for in-range items */}
                                        {inRange && (
                                            <div className="absolute inset-0 bg-primary/10 rounded-sm -z-10" />
                                        )}
                                        {/* Half backgrounds for start/end to connect the range visually */}
                                        {selected && tempValue?.to && !isDateEqual(tempValue.from, day) && isDateEqual(tempValue.to, day) && (
                                            <div className="absolute inset-y-0 left-0 w-1/2 bg-primary/10 -z-10" />
                                        )}
                                        {selected && tempValue?.to && isDateEqual(tempValue.from, day) && !isDateEqual(tempValue.to, day) && (
                                            <div className="absolute inset-y-0 right-0 w-1/2 bg-primary/10 -z-10" />
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className={cn(
                                                "h-8 w-full p-0 font-normal hover:bg-primary/20 transition-all z-10",
                                                selected && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground font-semibold shadow-sm rounded-md",
                                                today && !selected && "border-2 border-primary/40 font-medium",
                                                !selected && !today && !inRange && "hover:border border-primary/20",
                                                inRange && "rounded-none"
                                            )}
                                            onClick={() => handleDayClick(day)}
                                        >
                                            {day}
                                        </Button>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="p-2 border-t bg-muted/20 flex justify-between items-center">
                        <span className="text-xs text-muted-foreground ml-2">
                            {tempValue?.from && !tempValue?.to ? "Bitiş tarihi seçin..." : ""}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => {
                                setTempValue(undefined)
                                onChange?.(undefined)
                                setOpen(false)
                            }}
                        >
                            Temizle
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    )
}

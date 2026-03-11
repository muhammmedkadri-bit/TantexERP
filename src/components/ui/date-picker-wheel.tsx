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

interface DatePickerWheelProps {
    value?: Date
    onChange?: (date: Date | undefined) => void
    placeholder?: string
    disabled?: boolean
    className?: string
}

const MONTHS_TR = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
]

const DAYS_TR = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]

export function DatePickerWheel({
    value,
    onChange,
    placeholder = "Tarih Seçiniz",
    disabled = false,
    className,
}: DatePickerWheelProps) {
    const [open, setOpen] = React.useState(false)
    const [viewMonth, setViewMonth] = React.useState(value?.getMonth() ?? new Date().getMonth())
    const [viewYear, setViewYear] = React.useState(value?.getFullYear() ?? new Date().getFullYear())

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

        // Previous month padding
        for (let i = 0; i < firstDay; i++) {
            days.push(null)
        }

        // Current month days
        for (let i = 1; i <= daysInMonth; i++) {
            days.push(i)
        }

        return days
    }

    const handleDayClick = (day: number) => {
        // Timezone-safe: create date at noon to avoid midnight UTC conversion issues
        const newDate = new Date(viewYear, viewMonth, day, 12, 0, 0, 0)
        onChange?.(newDate)
        setOpen(false)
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

    const isSelected = (day: number) => {
        if (!value) return false
        return (
            value.getDate() === day &&
            value.getMonth() === viewMonth &&
            value.getFullYear() === viewYear
        )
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
                    variant="outline"
                    disabled={disabled}
                    className={cn(
                        "w-full justify-start text-left font-normal bg-background hover:bg-muted/50 transition-colors",
                        !value && "text-muted-foreground",
                        className
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4 text-primary/70" />
                    {value ? (
                        <span className="font-medium">
                            {format(value, "d MMMM yyyy", { locale: tr })}
                        </span>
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
                            {calendarDays.map((day, idx) => (
                                <div key={idx}>
                                    {day ? (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className={cn(
                                                "h-8 w-full p-0 font-normal hover:bg-primary/10 transition-all",
                                                isSelected(day) && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground font-semibold shadow-sm",
                                                isToday(day) && !isSelected(day) && "border-2 border-primary/40 font-medium",
                                                !isSelected(day) && !isToday(day) && "hover:border border-primary/20"
                                            )}
                                            onClick={() => handleDayClick(day)}
                                        >
                                            {day}
                                        </Button>
                                    ) : (
                                        <div className="h-8 w-full" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="p-2 border-t bg-muted/20 flex justify-end">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7"
                            onClick={() => {
                                const now = new Date()
                                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0)
                                onChange?.(today)
                                setViewMonth(today.getMonth())
                                setViewYear(today.getFullYear())
                                setOpen(false)
                            }}
                        >
                            Bugün
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    )
}

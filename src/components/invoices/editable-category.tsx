"use client";

import { useOptimistic, useTransition } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { DynamicIcon } from "@/components/ui/dynamic-icon";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { updateInvoiceCategory } from "@/lib/actions/invoices";
import { toast } from "sonner";

// --- Type Definitions ---

interface Category {
    id: string;
    name: string;
    color?: string | null;
    icon?: string | null;
}

interface EditableCategoryProps {
    invoiceId: string;
    currentCategory?: Category | null;
    categories: Category[];
}

// --- Component ---

export function EditableCategory({ invoiceId, currentCategory, categories }: EditableCategoryProps) {
    const [isPending, startTransition] = useTransition();

    /**
     * useOptimistic: Displays the optimistic value while the async action is pending.
     * On success, React reconciles with server state. On error (if caught), we call
     * toast and React automatically reverts to `currentCategory` once the transition ends.
     *
     * Reducer: receives the current state and the action payload, returns next state.
     */
    const [optimisticCategory, applyOptimisticUpdate] = useOptimistic(
        currentCategory ?? null,
        (_current: Category | null, next: Category | null) => next,
    );

    const handleUpdate = (selectedId: string | null) => {
        const next = selectedId ? (categories.find((c) => c.id === selectedId) ?? null) : null;

        startTransition(async () => {
            // Optimistic update — instantly reflected in UI
            applyOptimisticUpdate(next);
            const result = await updateInvoiceCategory(invoiceId, selectedId);

            if (!result.success) {
                // useOptimistic auto-reverts to `currentCategory` when the transition ends
                toast.error(result.error ?? "Kategori güncellenemedi.");
            } else {
                toast.success(result.message ?? "Kategori güncellendi.");
            }
        });
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={isPending}>
                <button
                    className={[
                        "flex items-center text-left transition-opacity rounded-md",
                        "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ring-offset-background",
                        isPending ? "opacity-50 cursor-wait pointer-events-none" : "hover:opacity-80",
                    ].join(" ")}
                >
                    {isPending ? (
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium border bg-zinc-50 text-zinc-400 border-zinc-200">
                            <Loader2 className="size-3 animate-spin" />
                            <span>Kaydediliyor…</span>
                        </div>
                    ) : optimisticCategory ? (
                        <div
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer"
                            style={{
                                backgroundColor: `${optimisticCategory.color ?? "#e2e8f0"}15`,
                                color: optimisticCategory.color ?? "#475569",
                                borderColor: `${optimisticCategory.color ?? "#e2e8f0"}30`,
                            }}
                        >
                            <DynamicIcon name={optimisticCategory.icon} className="size-3 shrink-0" />
                            <span>{optimisticCategory.name}</span>
                            <ChevronDown className="w-3 h-3 opacity-50 ml-0.5" />
                        </div>
                    ) : (
                        <div className="inline-flex items-center gap-1 h-6 px-2 rounded-md text-[11px] text-muted-foreground bg-gray-50 border border-zinc-200 cursor-pointer hover:bg-zinc-100">
                            Kategorisiz
                            <ChevronDown className="w-3 h-3 opacity-50" />
                        </div>
                    )}
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" side="top" sideOffset={4} className="w-[220px]">
                <DropdownMenuLabel>Kategori Seçin</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => handleUpdate(null)}>
                    <span className="text-muted-foreground text-sm">— Kategoriyi Temizle</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {categories.map((cat) => (
                    <DropdownMenuItem key={cat.id} onClick={() => handleUpdate(cat.id)} className="cursor-pointer">
                        <div
                            className="flex items-center gap-2 px-2 py-1 rounded-md w-full border"
                            style={{
                                backgroundColor: `${cat.color ?? "#e2e8f0"}15`,
                                color: cat.color ?? "#475569",
                                borderColor: `${cat.color ?? "#e2e8f0"}30`,
                            }}
                        >
                            <DynamicIcon name={cat.icon} className="size-3.5" />
                            <span className="text-xs font-medium">{cat.name}</span>
                        </div>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

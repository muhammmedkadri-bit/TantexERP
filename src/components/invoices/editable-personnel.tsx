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
import { updateInvoicePersonnel } from "@/lib/actions/invoices";
import { toast } from "sonner";

// --- Type Definitions ---

interface Personnel {
    id: string;
    name: string;
    color?: string | null;
    icon?: string | null;
}

interface EditablePersonnelProps {
    invoiceId: string;
    currentPersonnel?: Personnel | null;
    personnelList: Personnel[];
}

// --- Component ---

export function EditablePersonnel({ invoiceId, currentPersonnel, personnelList }: EditablePersonnelProps) {
    const [isPending, startTransition] = useTransition();

    /**
     * useOptimistic: Displays the optimistic value while the async action is pending.
     * On success, React reconciles with server state. On error, it automatically
     * reverts to `currentPersonnel` once the transition ends. No manual rollback needed.
     */
    const [optimisticPersonnel, applyOptimisticUpdate] = useOptimistic(
        currentPersonnel ?? null,
        (_current: Personnel | null, next: Personnel | null) => next,
    );

    const handleUpdate = (selectedId: string | null) => {
        const next = selectedId ? (personnelList.find((p) => p.id === selectedId) ?? null) : null;

        startTransition(async () => {
            // Optimistic update — instantly reflected in UI
            applyOptimisticUpdate(next);
            const result = await updateInvoicePersonnel(invoiceId, selectedId);

            if (!result.success) {
                // useOptimistic auto-reverts to `currentPersonnel` when the transition ends
                toast.error(result.error ?? "Sorumlu güncellenemedi.");
            } else {
                toast.success(result.message ?? "Sorumlu güncellendi.");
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
                    ) : optimisticPersonnel ? (
                        <div
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer max-w-[130px]"
                            style={{
                                backgroundColor: optimisticPersonnel.color ? `${optimisticPersonnel.color}1A` : "var(--muted)",
                                color: optimisticPersonnel.color ?? "var(--foreground)",
                                borderColor: optimisticPersonnel.color ? `${optimisticPersonnel.color}33` : "var(--border)",
                            }}
                            title={`Sorumlu: ${optimisticPersonnel.name}`}
                        >
                            {optimisticPersonnel.icon && (
                                <DynamicIcon name={optimisticPersonnel.icon} className="w-3 h-3 shrink-0" />
                            )}
                            <span className="truncate">{optimisticPersonnel.name}</span>
                            <ChevronDown className="w-3 h-3 opacity-50 ml-0.5 shrink-0" />
                        </div>
                    ) : (
                        <div className="inline-flex items-center gap-1 h-6 px-2 rounded-md text-[11px] text-muted-foreground bg-gray-50 border border-zinc-200 cursor-pointer hover:bg-zinc-100">
                            Sorumlu Ata
                            <ChevronDown className="w-3 h-3 opacity-50" />
                        </div>
                    )}
                </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" side="top" sideOffset={4} className="w-[220px]">
                <DropdownMenuLabel>Sorumlu Seçin</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => handleUpdate(null)}>
                    <span className="text-muted-foreground text-sm">— Sorumluyu Temizle</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {personnelList.map((p) => (
                    <DropdownMenuItem key={p.id} onClick={() => handleUpdate(p.id)} className="cursor-pointer">
                        <div
                            className="flex items-center gap-2 px-2 py-1 rounded-md w-full border"
                            style={{
                                backgroundColor: `${p.color ?? "#64748b"}15`,
                                color: p.color ?? "#475569",
                                borderColor: `${p.color ?? "#64748b"}30`,
                            }}
                        >
                            <DynamicIcon name={p.icon} className="size-3.5" />
                            <span className="text-xs font-medium">{p.name}</span>
                        </div>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

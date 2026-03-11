"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTransition } from "react";

interface PaginationControlsProps {
    totalPages: number;
    className?: string;
}

export function PaginationControls({ totalPages, className }: PaginationControlsProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const currentPage = Math.max(1, Number(searchParams.get("page")) || 1);

    const createPageURL = (pageNumber: number | string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", pageNumber.toString());
        return `?${params.toString()}`;
    };

    const getPaginationItems = (currentPage: number, totalPages: number) => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }

        const items: (number | string)[] = [];
        items.push(1);

        if (currentPage > 4) {
            items.push("...");
        }

        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);

        if (currentPage <= 4) {
            for (let i = 2; i <= 5; i++) items.push(i);
        } else if (currentPage >= totalPages - 3) {
            for (let i = totalPages - 4; i <= totalPages - 1; i++) items.push(i);
        } else {
            for (let i = start; i <= end; i++) items.push(i);
        }

        if (currentPage < totalPages - 3) {
            items.push("...");
        }

        items.push(totalPages);
        return items;
    };

    const paginationItems = getPaginationItems(currentPage, totalPages);

    const handlePageChange = (page: number | string) => {
        if (typeof page === "number") {
            const params = new URLSearchParams(searchParams.toString());
            params.set("page", page.toString());
            startTransition(() => {
                router.push(`${pathname}?${params.toString()}`);
            });
        }
    };

    if (totalPages <= 1) return null;

    return (
        <div className={cn("flex items-center justify-center mt-2",
            isPending && "opacity-50 pointer-events-none transition-opacity duration-200",
            className
        )}>
            <div className="flex items-center p-1 bg-white border border-zinc-200 rounded-lg shadow-sm relative">
                {isPending && (
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex items-center text-zinc-500 text-xs gap-1.5 opacity-80">
                        <Loader2 className="h-3 w-3 animate-spin" /> Yükleniyor...
                    </div>
                )}

                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
                    disabled={currentPage <= 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="flex items-center gap-1 mx-1">
                    {paginationItems.map((item, index) => (
                        <Button
                            key={index}
                            variant={item === currentPage ? "default" : "ghost"}
                            size="icon"
                            className={cn(
                                "h-8 w-8 text-sm font-medium transition-all duration-200",
                                item === currentPage
                                    ? "bg-zinc-900 text-white hover:bg-zinc-800 shadow-md scale-105"
                                    : item === "..."
                                        ? "cursor-default hover:bg-transparent text-zinc-400"
                                        : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                            )}
                            onClick={() => handlePageChange(item)}
                            disabled={item === "..."}
                        >
                            {item === "..." ? (
                                <MoreHorizontal className="h-3 w-3" />
                            ) : (
                                item
                            )}
                        </Button>
                    ))}
                </div>

                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-zinc-500 hover:text-zinc-900 disabled:opacity-30"
                    disabled={currentPage >= totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                >
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}

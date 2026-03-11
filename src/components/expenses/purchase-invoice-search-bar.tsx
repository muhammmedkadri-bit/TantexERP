"use client";

import { Input } from "@/components/ui/input";
import { Search, X, Loader2 } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";

export function PurchaseInvoiceSearchBar() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();
    const [searchValue, setSearchValue] = useState(searchParams.get("q") || "");

    // Sync input with URL when it changes (e.g. back button)
    useEffect(() => {
        setSearchValue(searchParams.get("q") || "");
    }, [searchParams]);

    // Handle search with debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchValue !== (searchParams.get("q") || "")) {
                const params = new URLSearchParams(searchParams.toString());
                if (searchValue.trim()) {
                    params.set("q", searchValue.trim());
                    params.set("page", "1"); // Reset to first page on search
                } else {
                    params.delete("q");
                }

                startTransition(() => {
                    router.push(`${pathname}?${params.toString()}`, { scroll: false });
                });
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchValue, router, pathname, searchParams]);

    const handleClear = () => {
        setSearchValue("");
        const params = new URLSearchParams(searchParams.toString());
        params.delete("q");
        router.push(`${pathname}?${params.toString()}`);
    };

    return (
        <div className="relative w-full max-w-md group">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                {isPending ? (
                    <Loader2 className="size-4 text-muted-foreground animate-spin" />
                ) : (
                    <Search className="size-4 text-muted-foreground group-focus-within:text-zinc-900 transition-colors" />
                )}
            </div>
            <Input
                type="text"
                placeholder="Tedarikçi, başlık veya fatura no ara..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="h-10 pl-9 pr-9 text-sm border-zinc-200 focus:border-zinc-400 focus:ring-0 transition-all bg-white"
            />
            {searchValue && (
                <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 size-7 text-muted-foreground hover:text-zinc-900"
                    onClick={handleClear}
                >
                    <X className="size-4" />
                </Button>
            )}
        </div>
    );
}

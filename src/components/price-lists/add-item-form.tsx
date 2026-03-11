"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Plus, Loader2 } from "lucide-react";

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
import { Card, CardContent } from "@/components/ui/card";
import { upsertPriceListItem } from "@/lib/actions/price-lists";

interface AddItemFormProps {
    priceListId: string;
    products: any[];
}

export function AddItemForm({ priceListId, products }: AddItemFormProps) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Filter products locally for the CommandList
    const [inputValue, setInputValue] = useState("");
    const open = inputValue.length > 0;
    const [processingId, setProcessingId] = useState<string | null>(null);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value);
    };

    const handleAddItem = async (productId: string) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setProcessingId(productId);

        try {
            const result = await upsertPriceListItem({
                priceListId: priceListId,
                productId: productId,
            });

            if (result.success) {
                toast.success("Ürün listeye eklendi.");
                setInputValue("");
                // Keep focus on input for rapid entry
                router.refresh();
            } else {
                toast.error(result.error || "Bir hata oluştu.");
            }
        } catch (error) {
            console.error("Error adding item:", error);
            toast.error("İşlem sırasında bir hata oluştu.");
        } finally {
            setIsSubmitting(false);
            setProcessingId(null);
        }
    };

    return (
        <Card className="border-none shadow-none bg-transparent p-0">
            <div className="flex w-full items-center gap-2">
                <div className="relative flex-1">
                    <Command className="rounded-lg border shadow-sm overflow-visible">
                        <CommandInput
                            placeholder="Ürün adı veya SKU ile ara..."
                            className="border-none focus:ring-0"
                            value={inputValue}
                            onValueChange={setInputValue}
                        />
                        {open && (
                            <div className="absolute top-full left-0 w-full z-50 bg-popover border rounded-md shadow-lg mt-1">
                                <CommandList>
                                    <CommandEmpty>Ürün bulunamadı.</CommandEmpty>
                                    <CommandGroup>
                                        {products.slice(0, 100).map((product) => (
                                            <CommandItem
                                                key={product.id}
                                                value={product.name + " " + product.sku}
                                                onSelect={() => handleAddItem(product.id)}
                                                className="cursor-pointer"
                                                disabled={isSubmitting}
                                            >
                                                <div className="flex flex-col">
                                                    <span className="font-medium">{product.name}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {product.sku} - {formatCurrency(product.sellingPrice)}
                                                    </span>
                                                </div>
                                                {processingId === product.id && (
                                                    <Loader2 className="ml-auto h-4 w-4 animate-spin" />
                                                )}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </div>
                        )}
                    </Command>
                </div>
            </div>
            {/* Helper text */}
            <p className="mt-2 text-xs text-muted-foreground px-1">
                * Aradığınız ürünü seçtiğiniz an listeye eklenecektir. (Instant Add)
            </p>
        </Card>
    );
}

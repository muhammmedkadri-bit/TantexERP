"use client";

import { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Pencil, Trash, List } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { deletePriceList } from "@/lib/actions/price-lists";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PriceListDialog } from "./price-list-dialog";

// This type must match the one returned by getPriceLists
export type PriceList = {
    id: string;
    name: string;
    type: "FIXED" | "DYNAMIC";
    adjustmentRate: any; // Decimal
    isDefault: boolean;
    isActive: boolean;
    _count: {
        items: number;
    };
    createdAt: Date;
    updatedAt: Date;
};

export const columns: ColumnDef<PriceList>[] = [
    {
        accessorKey: "name",
        header: "Liste Adı",
        cell: ({ row }) => <div className="font-medium">{row.getValue("name")}</div>,
    },
    {
        accessorKey: "type",
        header: "Tür",
        cell: ({ row }) => {
            const type = row.original.type;
            return (
                <Badge variant={type === "FIXED" ? "secondary" : "default"}>
                    {type === "FIXED" ? "Sabit Fiyat" : "Dinamik"}
                </Badge>
            );
        },
    },
    {
        accessorKey: "details",
        header: "Detay / Oran",
        cell: ({ row }) => {
            const type = row.original.type;
            if (type === "DYNAMIC") {
                const rate = Number(row.original.adjustmentRate);
                const isPositive = rate >= 0;
                return (
                    <span className={isPositive ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                        %{rate} {isPositive ? "(Artış)" : "(İndirim)"}
                    </span>
                );
            } else {
                return (
                    <span className="text-muted-foreground">
                        {row.original._count.items} Ürün
                    </span>
                );
            }
        },
    },
    {
        accessorKey: "isDefault",
        header: "Varsayılan",
        cell: ({ row }) => {
            return row.original.isDefault ? (
                <Badge variant="outline" className="border-green-500 text-green-600 bg-green-50">
                    Varsayılan
                </Badge>
            ) : null;
        },
    },
    {
        accessorKey: "isActive",
        header: "Durum",
        cell: ({ row }) => {
            return row.original.isActive ? (
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Aktif</Badge>
            ) : (
                <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">Pasif</Badge>
            );
        },
    },
    {
        id: "actions",
        cell: ({ row }) => {
            const priceList = row.original;
            const router = useRouter();

            const handleDelete = async () => {
                if (confirm("Bu fiyat listesini silmek istediğinize emin misiniz?")) {
                    const result = await deletePriceList(priceList.id);
                    if (result.success) {
                        toast.success("Fiyat listesi silindi.");
                        router.refresh();
                    } else {
                        toast.error(result.error);
                    }
                }
            };

            return (
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        onClick={() => router.push(`/products/price-lists/${priceList.id}`)}
                        title="Ürün Fiyatlarını Yönet"
                    >
                        <List className="h-4 w-4" />
                    </Button>
                    <PriceListDialog
                        priceList={priceList}
                        trigger={
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                                <Pencil className="h-4 w-4" />
                            </Button>
                        }
                    />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive/90" onClick={handleDelete}>
                        <Trash className="h-4 w-4" />
                    </Button>
                </div>
            );
        },
    },
];

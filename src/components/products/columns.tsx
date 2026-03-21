"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Package, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react"
import Link from "next/link"

export type Product = {
    id: string
    name: string
    sku: string
    unit: string
    sellingPrice: any
    purchasePrice: any
    currentStock: number
}

const formatCurrency = (value: any) => {
    return new Intl.NumberFormat("tr-TR", {
        style: "currency",
        currency: "TRY",
    }).format(Number(value))
}

function SortableColumnHeader({
    column,
    title,
    align = "left",
}: {
    column: any;
    title: string;
    align?: "left" | "right" | "center";
}) {
    const isSorted = column.getIsSorted();
    const Icon = isSorted === "asc"
        ? ChevronUp
        : isSorted === "desc"
            ? ChevronDown
            : ChevronsUpDown;

    const containerClasses = align === "right"
        ? "flex items-center justify-end gap-1.5"
        : align === "center"
            ? "flex items-center justify-center gap-1.5"
            : "flex items-center justify-start gap-1.5";

    return (
        <div
            className={`cursor-pointer select-none group transition-colors duration-200 ${
                isSorted ? "text-sky-500 font-medium" : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => column.toggleSorting(isSorted === "asc")}
        >
            <div className={containerClasses}>
                {title}
                <Icon
                    className={`h-3.5 w-3.5 transition-opacity ${
                        isSorted ? "opacity-100" : "opacity-30 group-hover:opacity-60"
                    }`}
                />
            </div>
        </div>
    );
}

export const columns: ColumnDef<Product>[] = [
    // 1. SELECT COLUMN (UPDATED TO MATCH OFFERS TABLE STYLE)
    {
        id: "select",
        header: ({ table }) => (
            <div className="w-[50px] flex justify-center items-center">
                <Checkbox
                    checked={table.getIsAllPageRowsSelected()}
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="Select all"
                    className="translate-y-[2px]"
                />
            </div>
        ),
        cell: ({ row }) => {
            const isSelected = row.getIsSelected();
            return (
                <div className="w-[50px] flex justify-center items-center">
                    {isSelected ? (
                        <Checkbox
                            checked={isSelected}
                            onCheckedChange={(value) => row.toggleSelected(!!value)}
                            aria-label="Select row"
                        />
                    ) : (
                        <div
                            className="size-8 rounded-lg bg-primary/10 flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer"
                            onClick={() => row.toggleSelected(true)}
                        >
                            <Package className="size-4 text-primary" />
                        </div>
                    )}
                </div>
            )
        },
        size: 50,
        minSize: 50,
        maxSize: 50,
        enableResizing: false,
        meta: {
            className: "w-[50px] p-0"
        }
    },

    // 2. NAME COLUMN (HEMEN YANINDA - PL-0 for tightest gap)
    {
        accessorKey: "name",
        header: ({ column }) => (
            // Sol boşluğu tamamen sıfırla (pl-0)
            <div className="pl-0 text-left">
                <SortableColumnHeader column={column} title="Ürün / Hizmet" />
            </div>
        ),
        cell: ({ row }) => {
            const product = row.original
            return (
                // Sol boşluk sıfır (pl-0)
                <div className="pl-0 flex flex-col items-start justify-center">
                    <Link href={`/products/${product.id}`} className="font-medium text-sm text-foreground hover:underline">
                        {product.name}
                    </Link>
                    {product.sku && (
                        <span className="text-xs text-muted-foreground">{product.sku}</span>
                    )}
                </div>
            )
        },
    },

    // ... Diğer sütunlar
    {
        accessorKey: "unit",
        header: ({ column }) => (
            <div className="text-center">Birim</div>
        ),
        cell: ({ row }) => (
            <div className="text-center">
                <Badge variant="secondary" className="font-normal">
                    {row.getValue("unit")}
                </Badge>
            </div>
        ),
    },
    {
        accessorKey: "purchasePrice",
        header: ({ column }) => <SortableColumnHeader column={column} title="Alış Fiyatı" align="right" />,
        cell: ({ row }) => {
            const amount = parseFloat(row.getValue("purchasePrice"))
            if (isNaN(amount)) return <div className="text-right text-muted-foreground">-</div>

            return <div className="text-right font-medium">{formatCurrency(amount)}</div>
        },
    },
    {
        accessorKey: "sellingPrice",
        header: ({ column }) => <SortableColumnHeader column={column} title="Satış Fiyatı" align="right" />,
        cell: ({ row }) => {
            const amount = parseFloat(row.getValue("sellingPrice"))
            return <div className="text-right font-medium">{formatCurrency(amount)}</div>
        },
    },
    {
        accessorKey: "currentStock",
        header: ({ column }) => {
            return (
                <div className="flex justify-end pr-0">
                    <SortableColumnHeader column={column} title="Mevcut Stok" align="right" />
                </div>
            )
        },
        cell: ({ row }) => {
            const stock = parseFloat(row.getValue("currentStock"))
            const unit = row.original.unit
            const isLowStock = stock <= 0

            return (
                <div className="flex items-center justify-end gap-2">
                    {isLowStock && (
                        <AlertTriangle className="size-4 text-red-500" />
                    )}
                    <span className={`font-bold ${isLowStock ? "text-red-600" : "text-zinc-900"}`}>
                        {stock}
                    </span>
                    <span className="text-xs text-muted-foreground font-normal">
                        {unit}
                    </span>
                </div>
            )
        },
    },
]

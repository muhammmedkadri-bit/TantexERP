"use client";

import { ProductsDataTable } from "@/components/products/data-table";
import { columns, Product } from "@/components/products/columns";

interface ProductsTableProps {
    products: Product[];
}

export function ProductsTable({ products }: ProductsTableProps) {
    return <ProductsDataTable columns={columns} data={products} />;
}

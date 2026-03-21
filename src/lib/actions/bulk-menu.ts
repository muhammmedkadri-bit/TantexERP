"use server";

import prisma from "@/lib/prisma";

export interface BulkMenuCategory {
    id: string;
    name: string;
    color: string | null;
    icon: string | null;
}

/**
 * Lazily fetched data for the BulkActionBar.
 * Called client-side only when the user first makes a selection.
 */
export async function getOfferBulkMenuData(): Promise<{
    salesCategories: BulkMenuCategory[];
    personnel: BulkMenuCategory[];
}> {
    const [salesCategories, personnel] = await Promise.all([
        prisma.category.findMany({
            where: { type: "SALE" },
            select: { id: true, name: true, color: true, icon: true },
            orderBy: { name: "asc" },
        }),
        prisma.category.findMany({
            where: { type: "EMPLOYEE" },
            select: { id: true, name: true, color: true, icon: true },
            orderBy: { name: "asc" },
        }),
    ]);

    return { salesCategories, personnel };
}

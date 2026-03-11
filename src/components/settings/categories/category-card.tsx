"use client";

import { useState } from "react";
import { Plus, Edit2, Trash2, ShoppingCart, Wallet, Users, MapPin, Tags, Package, BadgeCheck, LucideIcon } from "lucide-react";
import { CategoryType } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryDialog } from "./category-dialog";
import { deleteCategory } from "@/lib/actions/categories";
import { DynamicIcon } from "@/components/ui/dynamic-icon";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Category {
    id: string;
    name: string;
    type: CategoryType;
    icon: string | null;
    color: string | null;
    description: string | null;
}

interface CategoryCardProps {
    title: string;
    type: CategoryType;
    categories: Category[];
}

export function CategoryCard({
    title,
    type,
    categories,
}: CategoryCardProps) {
    const iconMap: Record<string, LucideIcon> = {
        SALE: ShoppingCart,
        EXPENSE: Wallet,
        EMPLOYEE: Users,
        CITY: MapPin,
        PRODUCT: Package,
        BRAND: BadgeCheck,
    };

    const Icon = iconMap[type] || Tags;
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | undefined>();
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);

    const handleEdit = (category: Category) => {
        setEditingCategory(category);
        setIsDialogOpen(true);
    };

    const handleAddNew = () => {
        setEditingCategory(undefined);
        setIsDialogOpen(true);
    };

    const handleDeleteClick = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setCategoryToDelete(id);
        setDeleteConfirmOpen(true);
    };

    const confirmDelete = async () => {
        if (!categoryToDelete) return;

        try {
            const result = await deleteCategory(categoryToDelete);
            if (result.success) {
                toast.success("Kategori silindi");
            } else {
                toast.error(result.error as string);
            }
        } catch (error) {
            toast.error("Silme işlemi başarısız");
        } finally {
            setDeleteConfirmOpen(false);
            setCategoryToDelete(null);
        }
    };

    return (
        <>
            <Card className="glass-card h-full border-none flex flex-col">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                    <div className="flex items-center gap-2">
                        <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Icon className="size-4 text-primary" />
                        </div>
                        <CardTitle className="text-base font-semibold">{title}</CardTitle>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-full"
                        onClick={handleAddNew}
                    >
                        <Plus className="size-4" />
                    </Button>
                </CardHeader>
                <CardContent className="flex-1">
                    <div className="flex flex-wrap gap-2">
                        {categories.length === 0 ? (
                            <p className="text-xs text-muted-foreground italic w-full py-4 text-center">
                                Henüz kategori eklenmedi
                            </p>
                        ) : (
                            categories.map((cat) => (
                                <div
                                    key={cat.id}
                                    className="group relative"
                                >
                                    <Badge
                                        variant="outline"
                                        className="pl-3 pr-2 py-1 flex items-center gap-2 cursor-default transition-all hover:pr-12 group"
                                        style={{
                                            backgroundColor: `${cat.color}10`,
                                            borderColor: `${cat.color}40`,
                                            color: cat.color || undefined
                                        }}
                                    >
                                        <DynamicIcon
                                            name={cat.icon}
                                            className="size-3.5"
                                        />
                                        {cat.name}

                                        <div className="absolute right-1 opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                                            <button
                                                onClick={() => handleEdit(cat)}
                                                className="p-1 hover:text-black hover:bg-black/5 rounded"
                                            >
                                                <Edit2 className="size-3" />
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteClick(cat.id, e)}
                                                className="p-1 hover:text-red-600 hover:bg-red-50 rounded"
                                            >
                                                <Trash2 className="size-3" />
                                            </button>
                                        </div>
                                    </Badge>
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>

            <CategoryDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                type={type}
                category={editingCategory}
            />

            <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Emin misiniz?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Bu kategoriyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>İptal</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
                            Sil
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

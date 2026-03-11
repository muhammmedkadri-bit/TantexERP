import { CategoryCard } from "@/components/settings/categories/category-card";
import { getAllCategories } from "@/lib/actions/categories";
import { CategoryType, type Category } from "@prisma/client";

export default async function CategoriesPage() {
    const categories: Category[] = await getAllCategories();

    const filterByType = (type: CategoryType) =>
        categories.filter((cat) => cat.type === type);

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Kategori ve Etiket Yönetimi</h2>
                <p className="text-muted-foreground">
                    Sistem genelinde kullanılacak harcamalar, satışlar ve çalışanlar için merkezi etiketler.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <CategoryCard
                    title="Satış Kategorileri"
                    type="SALE"
                    categories={filterByType("SALE")}
                />
                <CategoryCard
                    title="Gider Kategorileri"
                    type="EXPENSE"
                    categories={filterByType("EXPENSE")}
                />
                <CategoryCard
                    title="Çalışan Etiketleri"
                    type="EMPLOYEE"
                    categories={filterByType("EMPLOYEE")}
                />
                <CategoryCard
                    title="Şehir / Bölge Kategorileri"
                    type="CITY"
                    categories={filterByType("CITY")}
                />
                <CategoryCard
                    title="Ürün Kategorileri"
                    type="PRODUCT"
                    categories={filterByType("PRODUCT")}
                />
                <CategoryCard
                    title="Markalar"
                    type="BRAND"
                    categories={filterByType("BRAND")}
                />
            </div>
        </div>
    );
}

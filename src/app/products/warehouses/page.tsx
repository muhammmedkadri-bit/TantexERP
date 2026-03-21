import { getWarehousesWithStats, setDefaultWarehouse } from "@/lib/actions/warehouse";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, Coins, TrendingUp, Star, Plus, Package, ArrowRight } from "lucide-react";
import { CreateWarehouseDialog } from "@/components/warehouses/create-warehouse-dialog";
import Link from "next/link";

export const metadata = {
    title: "Depolar | Tantex ERP",
};

// ─── Format helpers ───────────────────────────────────────────────────────────
function formatCurrency(value: number) {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
}

// ─── Server Action wrapper for "Varsayılan Yap" button ───────────────────────
async function handleSetDefault(formData: FormData) {
    "use server";
    const id = formData.get("id") as string;
    await setDefaultWarehouse(id);
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function WarehousesPage() {
    const warehouses: any[] = await getWarehousesWithStats();

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Depolar</h1>
                    <p className="text-muted-foreground">Şube ve depo stok durumlarını yönetin.</p>
                </div>
                <CreateWarehouseDialog />
            </div>

            {/* Warehouse Cards Grid */}
            {warehouses.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {warehouses.map((warehouse) => (
                        <Card
                            key={warehouse.id}
                            className={`relative overflow-hidden transition-all group hover:shadow-md ${
                                warehouse.isDefault
                                    ? "border-primary/60 shadow-sm shadow-primary/10"
                                    : "hover:border-primary/30"
                            }`}
                        >
                            {/* Card Header */}
                            <CardHeader className="flex flex-row items-start justify-between pb-3 space-y-0">
                                <div className="space-y-1.5 flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {warehouse.isDefault && (
                                            <Badge className="bg-primary/10 text-primary border-primary/30 text-[11px] px-2 py-0.5">
                                                <Star className="h-3 w-3 mr-1 fill-primary" />
                                                Varsayılan
                                            </Badge>
                                        )}
                                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[11px]">
                                            Aktif
                                        </Badge>
                                    </div>
                                    <CardTitle className="text-xl truncate">{warehouse.name}</CardTitle>
                                    <p className="text-xs text-muted-foreground truncate">
                                        {warehouse.address || "Adres belirtilmemiş"}
                                    </p>
                                </div>
                                <div className="p-2 bg-muted rounded-lg group-hover:bg-primary/10 transition-colors ml-2 shrink-0">
                                    <Building2 className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                </div>
                            </CardHeader>

                            {/* Card Body — 3 financial stats */}
                            <CardContent className="pb-4">
                                <div className="grid grid-cols-1 gap-3">
                                    {/* Stat 1: Ürün Çeşidi */}
                                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Package className="h-4 w-4 shrink-0" />
                                            Ürün Çeşidi
                                        </div>
                                        <span className="text-sm font-bold">
                                            {warehouse.totalVariety} çeşit
                                        </span>
                                    </div>

                                    {/* Stat 2: Toplam Maliyet */}
                                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Coins className="h-4 w-4 shrink-0" />
                                            Toplam Maliyet
                                        </div>
                                        <span className="text-sm font-bold text-amber-600">
                                            {formatCurrency(warehouse.totalCost)}
                                        </span>
                                    </div>

                                    {/* Stat 3: Son 1 Ay Ciro */}
                                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <TrendingUp className="h-4 w-4 shrink-0" />
                                            Son 30 Gün Ciro
                                        </div>
                                        <span className="text-sm font-bold text-emerald-600">
                                            {formatCurrency(warehouse.lastMonthRevenue)}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>

                            {/* Card Footer — Set Default + Detail Link */}
                            <CardFooter className="bg-muted/20 border-t px-4 py-3 gap-2 flex-col">
                                <div className="flex gap-2 w-full">
                                    {/* Detail link — always visible */}
                                    <Button
                                        variant="default"
                                        size="sm"
                                        className="flex-1 text-xs h-8 gap-1.5"
                                        asChild
                                    >
                                        <Link href={`/products/warehouses/${warehouse.id}`}>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                            Depo Detaylarını Gör
                                        </Link>
                                    </Button>

                                    {/* Set default — only if not already default */}
                                    {!warehouse.isDefault && (
                                        <form action={handleSetDefault}>
                                            <input type="hidden" name="id" value={warehouse.id} />
                                            <Button
                                                type="submit"
                                                variant="outline"
                                                size="sm"
                                                className="text-xs h-8 hover:border-primary hover:text-primary transition-colors"
                                            >
                                                <Star className="h-3.5 w-3.5" />
                                            </Button>
                                        </form>
                                    )}
                                </div>
                                {warehouse.isDefault && (
                                    <p className="text-xs text-muted-foreground w-full text-center">
                                        Fatura formlarında otomatik seçili gelir
                                    </p>
                                )}
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-16 text-center bg-muted/10">
                    <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                        <Building2 className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">Henüz Depo Tanımlanmamış</h3>
                    <p className="text-muted-foreground max-w-sm mb-6">
                        Stok takibi yapmak için ilk deponuzu oluşturun. "Ana Depo" genellikle iyi bir başlangıçtır.
                    </p>
                    <CreateWarehouseDialog />
                </div>
            )}
        </div>
    );
}

import { getWarehouses } from "@/lib/actions/warehouse";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Package, Coins, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { CreateWarehouseDialog } from "@/components/warehouses/create-warehouse-dialog";

export default async function WarehousesPage() {
    const warehouses = await getWarehouses();

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
        }).format(value);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Depolar</h1>
                    <p className="text-muted-foreground">Şube ve depo stok durumlarını yönetin.</p>
                </div>
                <CreateWarehouseDialog />
            </div>

            {warehouses.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {warehouses.map((warehouse: any) => (
                        <Card key={warehouse.id} className="relative overflow-hidden group hover:border-primary/50 transition-colors">
                            <CardHeader className="flex flex-row items-start justify-between pb-2 space-y-0">
                                <div className="space-y-1">
                                    <Badge variant="outline" className="mb-2 bg-green-50 text-green-700 border-green-200">
                                        Aktif
                                    </Badge>
                                    <CardTitle className="text-xl">{warehouse.name}</CardTitle>
                                    <CardDescription>
                                        {warehouse.address || "Adres belirtilmemiş"}
                                    </CardDescription>
                                </div>
                                <div className="p-2 bg-muted rounded-lg group-hover:bg-primary/10 transition-colors">
                                    <Building2 className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 gap-4 mt-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center text-xs text-muted-foreground">
                                            <Package className="mr-1 h-3 w-3" />
                                            Ürün Çeşidi
                                        </div>
                                        <div className="text-2xl font-bold">
                                            {warehouse.totalProducts}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {warehouse.totalQuantity} Adet Toplam Stok
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center text-xs text-muted-foreground">
                                            <Coins className="mr-1 h-3 w-3" />
                                            Toplam Değer
                                        </div>
                                        <div className="text-2xl font-bold text-primary">
                                            {formatCurrency(warehouse.totalValue)}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="bg-muted/30 p-4">
                                <Button variant="ghost" className="w-full justify-between group-hover:text-primary" asChild>
                                    <Link href={`/products/warehouses/${warehouse.id}`}>
                                        Detaylara Git
                                        <ArrowRight className="h-4 w-4 ml-2" />
                                    </Link>
                                </Button>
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
                        Stok takibi yapmak için ilk deponuzu oluşturun. "Merkez Depo" genellikle iyi bir başlangıçtır.
                    </p>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        İlk Depoyu Oluştur
                    </Button>
                </div>
            )}
        </div>
    );
}

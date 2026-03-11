"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function SalesCharts({ topProducts, topCustomers }: { topProducts: any[], topCustomers: any[] }) {
    const TERMS_COLORS = ["#3b82f6", "#22c55e", "#eab308", "#f97316", "#ef4444"];

    return (
        <div className="grid gap-4 md:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>En Çok Satan Ürünler</CardTitle>
                    <CardDescription>Ciro bazlı ilk 5 ürün</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                    {topProducts.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={topProducts}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {topProducts.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={TERMS_COLORS[index % TERMS_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={((value: number) => `₺${value.toLocaleString('tr-TR')}`) as any} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">Veri Yok</div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>En İyi Müşteriler</CardTitle>
                    <CardDescription>Ciro bazlı ilk 5 müşteri</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {topCustomers.map((customer, index) => (
                            <div key={index} className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">
                                        {index + 1}
                                    </div>
                                    <span className="font-medium text-sm">{customer.name}</span>
                                </div>
                                <span className="font-bold text-sm">
                                    ₺{customer.value.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                        ))}
                        {topCustomers.length === 0 && <div className="text-center text-muted-foreground py-8">Veri Yok</div>}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

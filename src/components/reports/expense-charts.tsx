"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function ExpenseCharts({ data }: { data: any[] }) {
    const COLORS = ["#ef4444", "#f97316", "#eab308", "#8b5cf6", "#ec4899", "#64748b"];

    // Mapping Enums to Friendly Names if necessary, currently server assumes cleaned data or uses raw enums
    // We already enriched it with 'STOK ALIMI' and 'MAAŞLAR' labels in the server action.

    return (
        <Card className="col-span-2">
            <CardHeader>
                <CardTitle>Gider Dağılımı</CardTitle>
                <CardDescription>Kategori bazlı harcamalar</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
                {data.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                                outerRadius={150}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {data.map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={((value: number) => `₺${value.toLocaleString('tr-TR')}`) as any} />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">Veri Yok</div>
                )}
            </CardContent>
        </Card>
    );
}

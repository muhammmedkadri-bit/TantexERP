import {
    getOverviewStats,
    getSalesAnalytics,
} from "@/lib/actions/reports";
import { OverviewCharts } from "@/components/reports/overview-charts";
import { SalesCharts } from "@/components/reports/sales-charts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export default async function ReportsPage() {
    // Parallel Fetching for performance
    const [overviewData, salesData] = await Promise.all([
        getOverviewStats(),
        getSalesAnalytics(),
    ]);

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Raporlar & Analizler</h2>
                    <p className="text-muted-foreground">
                        İşletmenizin finansal sağlığı ve performans grafikleri.
                    </p>
                </div>
                <Button variant="outline" className="gap-2">
                    <Download className="size-4" />
                    Raporu İndir
                </Button>
            </div>

            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="overview">Genel Bakış</TabsTrigger>
                    <TabsTrigger value="sales">Satış Analizi</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                    <OverviewCharts
                        barData={overviewData.barChartData}
                        lineData={overviewData.lineChartData}
                    />
                </TabsContent>

                <TabsContent value="sales" className="space-y-4">
                    <SalesCharts
                        topProducts={salesData.topProducts}
                        topCustomers={salesData.topCustomers}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}

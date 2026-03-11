import { getExpenseReportData } from "@/lib/actions/expenses";
import { ExpenseStats } from "@/components/reports/expense-stats";
import { ExpenseTrendChart } from "@/components/reports/expense-trend-chart";
import { ExpenseCharts } from "@/components/reports/expense-charts";
import { RecentExpensesTable } from "@/components/reports/recent-expenses-table";
import { Button } from "@/components/ui/button";
import { Download, Calendar } from "lucide-react";

export default async function ExpenseReportsPage() {
    const data = await getExpenseReportData();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Gider Kokpiti</h3>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="gap-2">
                        <Calendar className="size-4" />
                        Bu Ay
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2">
                        <Download className="size-4" />
                        PDF İndir
                    </Button>
                </div>
            </div>

            {/* Row 1: KPI Cards */}
            <ExpenseStats data={data.kpis} />

            {/* Row 2: Visual Analysis */}
            <div className="grid gap-4 md:grid-cols-3">
                {/* Trend Chart (2/3 width) */}
                <ExpenseTrendChart data={data.trendData} />

                {/* Distribution Chart (1/3 width) */}
                <div className="md:col-span-1">
                    <ExpenseCharts data={data.distributionData} />
                </div>
            </div>

            {/* Row 3: Recent Transactions */}
            <RecentExpensesTable data={data.recentExpenses} />
        </div>
    );
}

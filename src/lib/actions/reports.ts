"use server";

import prisma from "@/lib/prisma";
import { startOfMonth, subMonths, format, startOfYear, endOfMonth, eachMonthOfInterval } from "date-fns";
import { tr } from "date-fns/locale";
import { serialize } from "@/lib/utils/serialize";

// 1. Overview Stats
export async function getOverviewStats() {
    try {
        const now = new Date();
        const sixMonthsAgo = subMonths(now, 5); // Last 6 months

        // Get monthly intervals
        const months = eachMonthOfInterval({
            start: startOfMonth(sixMonthsAgo),
            end: endOfMonth(now),
        });

        const labels = months.map(date => format(date, "MMMM", { locale: tr }));

        // Parallel fetch for revenue and expenses per month
        // This is a simplified loop. For production with huge data, raw SQL or single aggregation with group by is better.
        // But Prisma GroupBy by date (month) is tricky without raw query.
        // We'll iterate the months for simplicity as requested in "Task 2".

        const monthlyData = await Promise.all(months.map(async (monthDate) => {
            const start = startOfMonth(monthDate);
            const end = endOfMonth(monthDate);

            // Revenue (Sales Invoices)
            const revenueAgg = await prisma.invoice.aggregate({
                where: {
                    type: "SALE",
                    date: { gte: start, lte: end },
                },
                _sum: { grandTotal: true }
            });

            // Expenses (All outgoing money: Expense records + Purchase Invoices + Salary Payments)
            // Or simpler: FinancialMovements OUT.
            // Using FinancialMovements gives true "Cash Flow" expense (money leaving).
            // But usually "Expense" chart implies "Accrued Expense" (Bills + Salaries).
            // Let's stick to Cash Flow for "Movement" charts, and Accrual for "Profit/Loss".
            // The request says "Monthly Revenue/Expense Bar Chart".
            // We'll use Invoices (Sales) vs Invoices (Purchase) + Expense Records + Salaries.

            const purchaseAgg = await prisma.invoice.aggregate({
                where: {
                    type: "PURCHASE",
                    date: { gte: start, lte: end },
                },
                _sum: { grandTotal: true }
            });

            const expenseAgg = await prisma.expense.aggregate({
                where: {
                    date: { gte: start, lte: end },
                },
                _sum: { amount: true }
            });

            const salaryAgg = await prisma.salaryPayment.aggregate({
                where: {
                    paymentDate: { gte: start, lte: end },
                },
                _sum: { amount: true }
            });

            const revenue = Number(revenueAgg._sum.grandTotal) || 0;
            const expense = (Number(purchaseAgg._sum.grandTotal) || 0) +
                (Number(expenseAgg._sum.amount) || 0) +
                (Number(salaryAgg._sum.amount) || 0);

            return {
                name: format(monthDate, "MMM", { locale: tr }),
                gelir: revenue,
                gider: expense,
            };
        }));

        // Cash Flow Trend (Net Change per month)
        const cashFlowData = monthlyData.map(item => ({
            name: item.name,
            net: item.gelir - item.gider
        }));

        return serialize({
            barChartData: monthlyData,
            lineChartData: cashFlowData
        });
    } catch (error) {
        console.error("Failed to fetch overview stats:", error);
        return { barChartData: [], lineChartData: [] };
    }
}

// 2. Sales Analytics
export async function getSalesAnalytics() {
    try {
        // Top 5 Products
        const productsStats = await prisma.invoiceItem.groupBy({
            by: ['productId'],
            where: {
                invoice: { type: 'SALE' }
            },
            _sum: {
                totalAmount: true,
                quantity: true
            },
            orderBy: {
                _sum: {
                    totalAmount: 'desc'
                }
            },
            take: 5,
        });

        // Enrich with product names
        const topProducts = await Promise.all(productsStats.map(async (stat) => {
            const product = await prisma.product.findUnique({
                where: { id: stat.productId },
                select: { name: true }
            });
            return {
                name: product?.name || 'Bilinmeyen Ürün',
                value: Number(stat._sum.totalAmount) || 0
            };
        }));

        // Top 5 Customers
        const customerStats = await prisma.invoice.groupBy({
            by: ['contactId'],
            where: { type: 'SALE' },
            _sum: { grandTotal: true },
            orderBy: {
                _sum: { grandTotal: 'desc' }
            },
            take: 5
        });

        const topCustomers = await Promise.all(customerStats.map(async (stat) => {
            const contact = await prisma.contact.findUnique({
                where: { id: stat.contactId },
                select: { name: true }
            });
            return {
                name: contact?.name || 'Bilinmeyen Müşteri',
                value: Number(stat._sum.grandTotal) || 0
            };
        }));

        return serialize({ topProducts, topCustomers });
    } catch (error) {
        console.error("Failed to fetch sales analytics:", error);
        return { topProducts: [], topCustomers: [] };
    }
}

// 3. Expense Analytics
export async function getExpenseAnalytics() {
    try {
        const now = new Date();
        const currentMonthStart = startOfMonth(now);
        const currentMonthEnd = endOfMonth(now);
        const lastMonthStart = startOfMonth(subMonths(now, 1));
        const lastMonthEnd = endOfMonth(subMonths(now, 1));

        // --- 1. KPIs ---

        // Helper to get total potential expenses (Expenses + Purchase Invoices + Salaries) for a period
        const getTotalExpensesForPeriod = async (start: Date, end: Date) => {
            const expenseAgg = await prisma.expense.aggregate({
                where: { date: { gte: start, lte: end } },
                _sum: { amount: true }
            });
            const purchaseAgg = await prisma.invoice.aggregate({
                where: { type: "PURCHASE", date: { gte: start, lte: end } },
                _sum: { grandTotal: true }
            });
            const salaryAgg = await prisma.salaryPayment.aggregate({
                where: { paymentDate: { gte: start, lte: end } },
                _sum: { amount: true }
            });

            return (Number(expenseAgg._sum.amount) || 0) +
                (Number(purchaseAgg._sum.grandTotal) || 0) +
                (Number(salaryAgg._sum.amount) || 0);
        };

        const currentMonthTotal = await getTotalExpensesForPeriod(currentMonthStart, currentMonthEnd);
        const lastMonthTotal = await getTotalExpensesForPeriod(lastMonthStart, lastMonthEnd);

        // MoM Change
        let momChange = 0;
        if (lastMonthTotal > 0) {
            momChange = ((currentMonthTotal - lastMonthTotal) / lastMonthTotal) * 100;
        } else if (currentMonthTotal > 0) {
            momChange = 100; // If last month was 0 and this month > 0, it's 100% increase (technically infinite, but 100 indicates "new")
        }

        // Top Category (This Month) - Checking Expense Model only for specific categories
        const expensesByCategory = await prisma.expense.groupBy({
            by: ['category'],
            where: { date: { gte: currentMonthStart, lte: currentMonthEnd } },
            _sum: { amount: true },
            orderBy: { _sum: { amount: 'desc' } },
            take: 1
        });

        // We also need to consider Purchase Invoices and Salaries as "Categories" to be fair.
        // Let's compare the biggest Expense Category vs Total Purchases vs Total Salaries.
        const purchaseTotal = await prisma.invoice.aggregate({
            where: { type: "PURCHASE", date: { gte: currentMonthStart, lte: currentMonthEnd } },
            _sum: { grandTotal: true }
        });
        const salaryTotal = await prisma.salaryPayment.aggregate({
            where: { paymentDate: { gte: currentMonthStart, lte: currentMonthEnd } },
            _sum: { amount: true }
        });

        let topCategoryName = "Yok";
        let topCategoryValue = 0;

        // Candidate 1: Best Expense Category
        if (expensesByCategory.length > 0) {
            topCategoryName = expensesByCategory[0].category;
            topCategoryValue = Number(expensesByCategory[0]._sum.amount);
        }

        // Candidate 2: Purchases (Stok)
        const purchaseVal = Number(purchaseTotal._sum.grandTotal) || 0;
        if (purchaseVal > topCategoryValue) {
            topCategoryName = "STOK ALIMI";
            topCategoryValue = purchaseVal;
        }

        // Candidate 3: Salaries (Maaş)
        const salaryVal = Number(salaryTotal._sum.amount) || 0;
        if (salaryVal > topCategoryValue) {
            topCategoryName = "PERSONEL";
            topCategoryValue = salaryVal;
        }


        // --- 2. Trend Chart (Last 6 Months) ---
        const sixMonthsAgo = subMonths(now, 5);
        const months = eachMonthOfInterval({ start: startOfMonth(sixMonthsAgo), end: endOfMonth(now) });

        const trendData = await Promise.all(months.map(async (monthDate) => {
            const start = startOfMonth(monthDate);
            const end = endOfMonth(monthDate);
            const total = await getTotalExpensesForPeriod(start, end);
            return {
                name: format(monthDate, "MMM", { locale: tr }),
                value: total
            };
        }));


        // --- 3. Category Distribution (Donut - All Time or This Year? Let's do This Year to be relevant) ---
        // Actually, user context implies general view. Let's stick to "This Month" for distribution or "Last 6 Months"? 
        // Typically "Analytics" page defaults to current context. Let's do "This Month" distribution to match the Summary cards.
        // Re-fetching distribution for Current Month full breakdown.

        const allExpensesByCategory = await prisma.expense.groupBy({
            by: ['category'],
            where: { date: { gte: currentMonthStart, lte: currentMonthEnd } },
            _sum: { amount: true },
        });

        const distributionData = [
            ...allExpensesByCategory.map(item => ({
                name: item.category,
                value: Number(item._sum.amount) || 0
            })),
            { name: "STOK ALIMI", value: purchaseVal },
            { name: "MAAŞLAR", value: salaryVal }
        ].filter(item => item.value > 0);


        // --- 4. Recent Large Expenses (Table) ---
        // Fetch top 5 from all 3 sources and sort/limit in memory (efficient enough for top 5)
        const recentExpenses = await prisma.expense.findMany({
            orderBy: { amount: 'desc' },
            take: 5,
            include: { account: true }, // Determine source?
        });
        const recentPurchases = await prisma.invoice.findMany({
            where: { type: "PURCHASE" },
            orderBy: { grandTotal: 'desc' },
            take: 5,
            include: { contact: true }
        });
        const recentSalaries = await prisma.salaryPayment.findMany({
            orderBy: { amount: 'desc' },
            take: 5,
            include: { employee: true }
        });

        // Normalize and merge
        const combinedRecent = [
            ...recentExpenses.map(e => ({
                id: e.id,
                date: e.date,
                description: e.description,
                category: e.category as string,
                amount: Number(e.amount),
                type: 'expense'
            })),
            ...recentPurchases.map(p => ({
                id: p.id,
                date: p.date,
                description: `Alış Faturası - ${p.contact.name}`,
                category: 'STOK ALIMI',
                amount: Number(p.grandTotal),
                type: 'invoice'
            })),
            ...recentSalaries.map(s => ({
                id: s.id,
                date: s.paymentDate,
                description: `Maaş Ödemesi - ${s.employee.name}`,
                category: 'PERSONEL',
                amount: Number(s.amount),
                type: 'salary'
            }))
        ];

        // Sort by amount desc and take 5
        const top5Expenses = combinedRecent
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 5);


        return serialize({
            kpis: {
                totalExpenses: currentMonthTotal,
                topCategory: topCategoryName,
                momChange: momChange
            },
            trendData,
            distributionData,
            recentExpenses: top5Expenses
        });

    } catch (error) {
        console.error("Failed to fetch expense analytics:", error);
        return {
            kpis: { totalExpenses: 0, topCategory: "-", momChange: 0 },
            trendData: [],
            distributionData: [],
            recentExpenses: []
        };
    }
}

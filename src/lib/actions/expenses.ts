"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";
import { ExpenseCategory } from "@prisma/client";
import { startOfMonth, subMonths, format, endOfMonth, eachMonthOfInterval } from "date-fns";
import { tr } from "date-fns/locale";

const expenseSchema = z.object({
    description: z.string().min(2, "Açıklama en az 2 karakter olmalıdır"),
    amount: z.number().positive("Tutar pozitif olmalıdır"),
    category: z.nativeEnum(ExpenseCategory),
    date: z.date(),
    accountId: z.string().min(1, "Hesap seçilmelidir"),
});

export async function createExpense(data: z.infer<typeof expenseSchema>) {
    try {
        const validatedFields = expenseSchema.safeParse(data);

        if (!validatedFields.success) {
            return {
                error: validatedFields.error.flatten().fieldErrors,
            };
        }

        const { description, amount, category, date, accountId } = validatedFields.data;

        // Atomic transaction: Create expense + financial movement
        const expense = await prisma.$transaction(async (tx) => {
            // 1. Create Expense record
            const newExpense = await tx.expense.create({
                data: {
                    description,
                    amount,
                    category,
                    date,
                    accountId,
                },
            });

            // 2. Create FinancialMovement (OUT)
            await tx.financialMovement.create({
                data: {
                    type: "OUT",
                    amount,
                    description: `Gider - ${description}`,
                    date,
                    accountId,
                    contactId: null, // General expenses don't have a contact
                },
            });

            return newExpense;
        });

        revalidatePath("/expenses/general");
        revalidatePath("/cash");
        return { success: true, data: serialize(expense) };
    } catch (error) {
        console.error("Failed to create expense - FULL ERROR:", error);
        console.error("Error stack:", (error as Error).stack);
        return { error: `Gider oluşturulamadı: ${(error as Error).message}` };
    }
}

export async function getExpenses() {
    try {
        const expenses = await prisma.expense.findMany({
            include: {
                account: {
                    select: {
                        id: true,
                        name: true,
                        type: true,
                    },
                },
            },
            orderBy: {
                date: "desc",
            },
        });

        return serialize(expenses);
    } catch (error) {
        console.error("Failed to fetch expenses:", error);
        return serialize([]);
    }
}

export async function deleteExpense(id: string) {
    try {
        // Get expense details first
        const expense = await prisma.expense.findUnique({
            where: { id },
        });

        if (!expense) {
            return { error: "Gider bulunamadı" };
        }

        // Atomic transaction: Delete expense + reverse financial movement
        await prisma.$transaction(async (tx) => {
            // 1. Delete the expense
            await tx.expense.delete({
                where: { id },
            });

            // 2. Create reverse FinancialMovement (IN to cancel the OUT)
            await tx.financialMovement.create({
                data: {
                    type: "IN",
                    amount: expense.amount,
                    description: `Gider İptali - ${expense.description}`,
                    date: new Date(),
                    accountId: expense.accountId,
                    contactId: null, // General expenses don't have a contact
                },
            });
        });

        revalidatePath("/expenses/general");
        revalidatePath("/cash");
        return { success: true };
    } catch (error) {
        console.error("Failed to delete expense:", error);
        return { error: "Gider silinemedi. Lütfen tekrar deneyin." };
    }
}

export async function getExpenseReportData() {
    try {
        const now = new Date();
        const currentMonthStart = startOfMonth(now);
        const currentMonthEnd = endOfMonth(now);
        const lastMonthStart = startOfMonth(subMonths(now, 1));
        const lastMonthEnd = endOfMonth(subMonths(now, 1));

        // --- 1. KPIs ---

        // Helper to get total potential expenses (Expenses + Purchase Invoices + Salaries) for a period
        const getExpensesForPeriod = async (start: Date, end: Date) => {
            const expenseAgg = await prisma.expense.aggregate({
                where: { date: { gte: start, lte: end } },
                _sum: { amount: true },
                _count: { _all: true }
            });
            const purchaseAgg = await prisma.invoice.aggregate({
                where: { type: "PURCHASE", date: { gte: start, lte: end } },
                _sum: { grandTotal: true },
                _count: { _all: true }
            });
            const salaryAgg = await prisma.salaryPayment.aggregate({
                where: { paymentDate: { gte: start, lte: end } },
                _sum: { amount: true },
                _count: { _all: true }
            });

            const totalAmount = (Number(expenseAgg._sum.amount) || 0) +
                (Number(purchaseAgg._sum.grandTotal) || 0) +
                (Number(salaryAgg._sum.amount) || 0);

            const totalCount = (Number(expenseAgg._count._all) || 0) +
                (Number(purchaseAgg._count._all) || 0) +
                (Number(salaryAgg._count._all) || 0);

            return { totalAmount, totalCount };
        };

        const currentMonth = await getExpensesForPeriod(currentMonthStart, currentMonthEnd);
        const lastMonth = await getExpensesForPeriod(lastMonthStart, lastMonthEnd);

        // MoM Change (Amount)
        let momChange = 0;
        if (lastMonth.totalAmount > 0) {
            momChange = ((currentMonth.totalAmount - lastMonth.totalAmount) / lastMonth.totalAmount) * 100;
        } else if (currentMonth.totalAmount > 0) {
            momChange = 100;
        }

        // Avg Transaction Amount
        const avgTransactionAmount = currentMonth.totalCount > 0
            ? currentMonth.totalAmount / currentMonth.totalCount
            : 0;

        // Top Category (This Month)
        const expensesByCategory = await prisma.expense.groupBy({
            by: ['category'],
            where: { date: { gte: currentMonthStart, lte: currentMonthEnd } },
            _sum: { amount: true },
            orderBy: { _sum: { amount: 'desc' } },
            take: 1
        });

        // Compare with Purchases and Salaries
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
            const data = await getExpensesForPeriod(start, end);
            return {
                name: format(monthDate, "MMM", { locale: tr }),
                value: data.totalAmount
            };
        }));


        // --- 3. Category Distribution (This Month) ---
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
        const recentExpenses = await prisma.expense.findMany({
            orderBy: { amount: 'desc' },
            take: 5,
            include: { account: true },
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
                totalExpenses: currentMonth.totalAmount,
                topCategory: topCategoryName,
                avgTransaction: avgTransactionAmount,
                momChange: momChange
            },
            trendData,
            distributionData,
            recentExpenses: top5Expenses
        });

    } catch (error) {
        console.error("Failed to fetch expense report data:", error);
        return {
            kpis: { totalExpenses: 0, topCategory: "-", avgTransaction: 0, momChange: 0 },
            trendData: [],
            distributionData: [],
            recentExpenses: []
        };
    }
}

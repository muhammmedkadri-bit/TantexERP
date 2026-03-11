"use server";

import prisma from "@/lib/prisma";
import { serialize } from "@/lib/utils/serialize";
import { startOfMonth, endOfMonth } from "date-fns";

export async function getDashboardStats() {
    try {
        const now = new Date();
        const monthStart = startOfMonth(now);
        const monthEnd = endOfMonth(now);

        // 1. Total Revenue (Current Month Sales)
        const currentMonthSales = await prisma.invoice.aggregate({
            where: {
                type: "SALE",
                date: {
                    gte: monthStart,
                    lte: monthEnd,
                },
            },
            _sum: { grandTotal: true }
        });
        const totalRevenue = Number(currentMonthSales._sum.grandTotal) || 0;

        // 2. Total Cash Assets (Sum of all Cash/Bank Accounts)
        // We calculate this by summing all FinancialMovements where accountId is NOT NULL
        // IN (Positive) - OUT (Negative)
        const totalCashIn = await prisma.financialMovement.aggregate({
            where: { accountId: { not: null }, type: "IN" },
            _sum: { amount: true }
        });
        const totalCashOut = await prisma.financialMovement.aggregate({
            where: { accountId: { not: null }, type: "OUT" },
            _sum: { amount: true }
        });
        const totalCash = (Number(totalCashIn._sum.amount) || 0) - (Number(totalCashOut._sum.amount) || 0);

        // 3. Pending Receivables (Bekleyen Tahsilat)
        // Source of Truth: Contact Balances (Calculated same as Contacts page)
        // We must calculate manually because 'balance' is not a DB field.
        const allContacts = await prisma.contact.findMany({
            where: { type: "CUSTOMER" },
            include: {
                financialMovements: {
                    select: { amount: true, description: true }
                }
            }
        });

        const pendingReceivables = allContacts.reduce((total, contact) => {
            const balance = contact.financialMovements.reduce((acc, mov) => {
                if (mov.description?.includes("Borç") || mov.description?.includes("Alacak")) {
                    return acc + Number(mov.amount);
                } else if (mov.description?.includes("Tahsilat") || mov.description?.includes("Ödeme")) {
                    return acc - Number(mov.amount);
                }
                return acc;
            }, 0);

            return balance > 0 ? total + balance : total;
        }, 0);

        // 3. Total Payables (Outstanding Supplier Debt)
        // Total Purchase Invoices (All Time) - Total Purchase Payments (All Time)
        const totalPurchaseDebt = await prisma.invoice.aggregate({
            where: { type: "PURCHASE" },
            _sum: { grandTotal: true }
        });
        const totalPurchasePayments = await prisma.financialMovement.aggregate({
            where: {
                invoice: { type: "PURCHASE" },
                type: "OUT"
            },
            _sum: { amount: true }
        });
        const payables = (Number(totalPurchaseDebt._sum.grandTotal) || 0) - (Number(totalPurchasePayments._sum.amount) || 0);

        // 4. Net Position (Solvency)
        const netPosition = totalCash - payables;

        // 5. Recent Activity
        const recentInvoices = await prisma.invoice.findMany({
            take: 5,
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                type: true,
                invoiceNumber: true,
                grandTotal: true,
                createdAt: true,
                contact: { select: { name: true } }
            }
        });

        const recentPayments = await prisma.financialMovement.findMany({
            where: {
                accountId: { not: null } // Only show actual cash transactions
            },
            take: 5,
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                type: true,
                amount: true,
                createdAt: true,
                description: true,
                contact: { select: { name: true } },
                invoice: { select: { invoiceNumber: true } }
            }
        });

        const recentActivity = [
            ...recentInvoices.map((inv) => ({
                id: inv.id,
                type: inv.type === "SALE" ? ("invoice" as const) : ("purchase" as const),
                description: inv.type === "SALE" ? `Fatura: ${inv.invoiceNumber}` : `Alış Faturası: ${inv.invoiceNumber}`,
                contact: inv.contact?.name ?? "Genel İşlem",
                amount: Number(inv.grandTotal),
                createdAt: inv.createdAt,
            })),
            ...recentPayments.map((pay) => ({
                id: pay.id,
                type: pay.description?.includes("Tahsilat") ? ("payment" as const) : ("expense_payment" as const),
                description: pay.description?.includes("Tahsilat")
                    ? `Tahsilat: ${pay.invoice?.invoiceNumber || "N/A"}`
                    : `Ödeme: ${pay.invoice?.invoiceNumber || "N/A"}`,
                contact: pay.contact?.name ?? pay.description ?? "Genel İşlem",
                amount: Number(pay.amount),
                createdAt: pay.createdAt,
            })),
        ]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5);


        return serialize({
            totalRevenue,
            totalCash,
            receivables: pendingReceivables, // Now correctly maps to "Bekleyen Tahsilat"
            recentActivity,
        });
    } catch (error) {
        // Database connection error - return empty stats
        if ((error as any)?.code === "ECONNREFUSED" || (error as any)?.code === "P1001") {
            return serialize({
                totalRevenue: 0,
                totalCash: 0,
                receivables: 0,
                recentActivity: [],
            });
        }
        console.error("Failed to fetch dashboard stats:", error);
        return serialize({
            totalRevenue: 0,
            totalCash: 0,
            receivables: 0,
            recentActivity: [],
        });
    }
}

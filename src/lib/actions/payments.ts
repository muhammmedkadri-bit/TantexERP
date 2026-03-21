"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";
import { MovementType, Prisma } from "@prisma/client";
import { getPaymentThreshold } from "@/lib/utils/payment-utils";

// Runtime-safe PaymentStatus const (see invoices.ts for full explanation)
const PaymentStatus = {
    PAID: "PAID",
    UNPAID: "UNPAID",
    CANCELLED: "CANCELLED",
    PARTIAL: "PARTIAL",
} as const;
type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

const paymentSchema = z.object({
    invoiceId: z.string().min(1, "Fatura ID'si gereklidir"),
    amount: z.number().min(0.01, "Tutar 0'dan büyük olmalıdır"),
    accountId: z.string().min(1, "Hesap seçilmelidir"),
    date: z.date().default(() => new Date()),
    description: z.string().optional(),
});

export async function addPayment(data: z.infer<typeof paymentSchema>) {
    const validatedFields = paymentSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            error: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { invoiceId, amount, accountId, date, description } = validatedFields.data;

    try {
        // ATOMIC TRANSACTION: Both movements must succeed or both fail
        const result = await prisma.$transaction(async (tx) => {
            // 1. Get invoice details to verify amount and get contactId
            const invoice = await tx.invoice.findUnique({
                where: { id: invoiceId },
                select: {
                    id: true,
                    invoiceNumber: true,
                    contactId: true,
                    grandTotal: true,
                    type: true,
                    status: true,
                    currency: true,
                }
            });

            if (!invoice) {
                throw new Error("Fatura bulunamadı");
            }

            // Determine direction based on Invoice Type
            const isPurchase = invoice.type === "PURCHASE";
            // For Purchase: we PAY money (OUT). For Sales: we COLLECT money (IN).
            const movementType = isPurchase ? MovementType.OUT : MovementType.IN;
            const descriptionPrefix = isPurchase ? "Ödeme" : "Tahsilat";

            // 2. Fetch existing payments separately using the correct filter
            // We only sum payments that match the current direction
            const existingPayments = await tx.financialMovement.findMany({
                where: {
                    invoiceId: invoice.id,
                    type: movementType,
                    description: { contains: descriptionPrefix }
                },
                select: { amount: true }
            });

            // Calculate total paid amount
            const totalPaid = existingPayments.reduce(
                (sum, mov) => sum + Number(mov.amount),
                0
            );
            const remainingBalance = Number(invoice.grandTotal) - totalPaid;
            const threshold = getPaymentThreshold(invoice.currency);

            if (remainingBalance <= threshold || invoice.status === "PAID") {
                throw new Error("Bu faturanın kalan borcu bulunmamaktadır, ödeme eklenemez.");
            }

            // Validate payment amount
            if (amount > remainingBalance + threshold) {
                throw new Error(
                    `Ödeme tutarı kalan bakiyeden (${remainingBalance.toFixed(2)}) fazla olamaz`
                );
            }

            // 3. Create FinancialMovement
            const paymentDescription = description
                ? `${descriptionPrefix} - ${description}`
                : `${descriptionPrefix} - Fatura: ${invoice.invoiceNumber}`;

            await tx.financialMovement.create({
                data: {
                    contactId: invoice.contactId,
                    accountId: accountId,
                    invoiceId: invoiceId,
                    amount: amount,
                    type: movementType,
                    date: date,
                    description: paymentDescription,
                } satisfies Prisma.FinancialMovementUncheckedCreateInput,
            });

            // --- SYNC ACCOUNT BALANCE ---
            // SALE (Tahsilat): Para kasaya GİRİYOR → bakiye artar (+)
            // PURCHASE (Ödeme): Para kasadan ÇIKIYOR → bakiye azalır (-)
            const accountBalanceChange = isPurchase ? -amount : amount;
            await tx.account.update({
                where: { id: accountId },
                data: {
                    balance: { increment: accountBalanceChange }
                }
            });

            // --- SYNC INVOICE STATUS & BALANCES ---
            const newPaidAmount = totalPaid + amount;
            const newRemainingBalance = Number(invoice.grandTotal) - newPaidAmount;

            let newStatus: PaymentStatus = PaymentStatus.PARTIAL;
            if (newRemainingBalance <= 0.01) {
                newStatus = PaymentStatus.PAID;
            }

            await tx.invoice.update({
                where: { id: invoiceId },
                data: {
                    paidAmount: newPaidAmount,
                    remainingBalance: newRemainingBalance,
                    status: newStatus,
                }
            });

            // --- SYNC CONTACT BALANCE (Double-Entry Balance Kuralı) ---
            // Ödeme yapıldığında/tahsil edildiğinde carinin ana bakiyesinden bu tutarı düşüyoruz.
            // PURCHASE (Alış): Ödeme yapıyoruz -> Cari Alacağı (Liability) azalır.
            // SALE (Satış): Tahsilat yapıyoruz -> Cari Borcu (Receivable) azalır.
            await tx.contact.update({
                where: { id: invoice.contactId },
                data: {
                    currentBalance: {
                        decrement: amount
                    }
                }
            });

            return {
                totalPaid: newPaidAmount,
                grandTotal: Number(invoice.grandTotal),
            };
        });

        revalidatePath("/invoices");
        revalidatePath("/expenses/invoices");
        revalidatePath("/finance");
        revalidatePath("/contacts");

        return serialize({ success: true, ...result });
    } catch (error) {
        // Database connection error - silent fallback
        if ((error as any)?.code === "ECONNREFUSED" || (error as any)?.code === "P1001") {
            return { error: "Veritabanı bağlantısı kurulamadı. Lütfen veritabanını başlatın." };
        }

        console.error("Failed to add payment:", error);

        // Return specific error message if available
        if (error instanceof Error) {
            return { error: error.message };
        }

        return { error: "Ödeme kaydedilirken bir hata oluştu." };
    }
}

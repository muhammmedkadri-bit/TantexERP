"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";

const accountSchema = z.object({
    name: z.string().min(2, "Hesap adı en az 2 karakter olmalıdır"),
    type: z.enum(["CASH", "BANK"], { message: "Nakit veya Banka seçilmelidir" }),
    currency: z.enum(["TRY", "USD", "EUR"]).default("TRY"),
});

const manualTransactionSchema = z.object({
    accountId: z.string().min(1, "Hesap seçilmelidir"),
    type: z.enum(["IN", "OUT"]),
    amount: z.number().min(0.01, "Tutar 0'dan büyük olmalıdır"),
    description: z.string().optional(),
    date: z.date().default(() => new Date()),
    category: z.string().optional(),
});

const transferSchema = z.object({
    sourceAccountId: z.string().min(1, "Kaynak hesap seçilmelidir"),
    targetAccountId: z.string().min(1, "Hedef hesap seçilmelidir"),
    amount: z.number().min(0.01, "Tutar 0'dan büyük olmalıdır"),
    description: z.string().optional(),
    date: z.date().default(() => new Date()),
});

const reconcileSchema = z.object({
    accountId: z.string().min(1, "Hesap seçilmelidir"),
    realBalance: z.number(),
    description: z.string().optional(),
});

export async function getAccounts() {
    try {
        const accounts = await prisma.account.findMany({
            include: {
                financialMovements: {
                    // Include ALL movements (expenses, payroll, payments, etc.)
                    // No WHERE filter - we need to count everything
                    select: {
                        amount: true,
                        type: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        // Calculate balance for each account from movements
        const accountsWithBalance = accounts.map((account) => {
            const balance = account.financialMovements.reduce((acc, mov) => {
                return mov.type === "IN" ? acc + Number(mov.amount) : acc - Number(mov.amount);
            }, 0);

            return {
                ...account,
                balance,
            };
        });

        return serialize(accountsWithBalance);
    } catch (error) {
        // Database connection error - return empty list with silent fallback
        if ((error as any)?.code === 'ECONNREFUSED' || (error as any)?.code === 'P1001') {
            return serialize([]);
        }
        console.error("Failed to fetch accounts:", error);
        return serialize([]);
    }
}

export async function createAccount(data: z.infer<typeof accountSchema>) {
    const validatedFields = accountSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            error: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await prisma.account.create({
            data: validatedFields.data,
        });

        revalidatePath("/finance");
        return { success: true };
    } catch (error) {
        // Database connection error - silent fallback
        if ((error as any)?.code === 'ECONNREFUSED' || (error as any)?.code === 'P1001') {
            return { error: "Veritabanı bağlantısı kurulamadı. Lütfen veritabanını başlatın." };
        }
        console.error("Failed to create account:", error);
        return { error: "Hesap oluşturulurken bir hata oluştu." };
    }
}

export async function getAccountMovements(accountId?: string) {
    try {
        const movements = await prisma.financialMovement.findMany({
            where: accountId
                ? { accountId } // Specific account
                : { accountId: { not: null } }, // ALL Cash/Bank transactions (exclude Accruals/Unpaid)
            include: {
                contact: {
                    select: {
                        name: true,
                    },
                },
                account: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: {
                date: "desc",
            },
            take: 50, // Limit to last 50 transactions
        });

        return serialize(movements);
    } catch (error) {
        // Database connection error - return empty list with silent fallback
        if ((error as any)?.code === 'ECONNREFUSED' || (error as any)?.code === 'P1001') {
            return serialize([]);
        }
        console.error("Failed to fetch movements:", error);
        return serialize([]);
    }
}
export async function getAccountById(id: string) {
    try {
        const account = await prisma.account.findUnique({
            where: { id },
            include: {
                financialMovements: {
                    select: {
                        id: true,
                        amount: true,
                        type: true,
                        date: true,
                        description: true,
                    },
                    orderBy: {
                        date: 'desc'
                    }
                },
            },
        });

        if (!account) return { success: false, error: "Hesap bulunamadı" };

        const balance = account.financialMovements.reduce((acc, mov) => {
            return mov.type === "IN" ? acc + Number(mov.amount) : acc - Number(mov.amount);
        }, 0);

        return { success: true, data: serialize({ ...account, balance }) };
    } catch (error) {
        console.error("Failed to fetch account:", error);
        return { success: false, error: "Hesap detayları alınamadı" };
    }
}

export async function createManualTransaction(data: z.infer<typeof manualTransactionSchema>) {
    const validated = manualTransactionSchema.safeParse(data);
    if (!validated.success) return { error: "Geçersiz veri" };

    try {
        await prisma.financialMovement.create({
            data: {
                accountId: validated.data.accountId,
                type: validated.data.type,
                amount: validated.data.amount,
                description: validated.data.description || "Manuel İşlem",
                date: validated.data.date,
                // category could be stored in description or a new field if available
                // for now ignoring category field as it's not in schema
            },
        });
        revalidatePath("/finance");
        revalidatePath(`/finance/cash-banks/${validated.data.accountId}`);
        return { success: true };
    } catch (error) {
        console.error("Manual transaction failed:", error);
        return { error: "İşlem kaydedilemedi" };
    }
}

export async function transferFunds(data: z.infer<typeof transferSchema>) {
    const validated = transferSchema.safeParse(data);
    if (!validated.success) return { error: "Geçersiz veri" };

    const { sourceAccountId, targetAccountId, amount, description, date } = validated.data;

    if (sourceAccountId === targetAccountId) {
        return { error: "Kaynak ve hedef hesap aynı olamaz" };
    }

    try {
        await prisma.$transaction([
            // Out from Source
            prisma.financialMovement.create({
                data: {
                    accountId: sourceAccountId,
                    type: "OUT",
                    amount: amount,
                    description: description || `Transfer Giden -> Hedef Hesap`,
                    date: date,
                },
            }),
            // In to Target
            prisma.financialMovement.create({
                data: {
                    accountId: targetAccountId,
                    type: "IN",
                    amount: amount,
                    description: description || `Transfer Gelen <- Kaynak Hesap`,
                    date: date,
                },
            }),
        ]);

        revalidatePath("/finance");
        revalidatePath(`/finance/cash-banks/${sourceAccountId}`);
        revalidatePath(`/finance/cash-banks/${targetAccountId}`);
        return { success: true };
    } catch (error) {
        console.error("Transfer failed:", error);
        return { error: "Transfer işlemi başarısız" };
    }
}

export async function reconcileBalance(data: z.infer<typeof reconcileSchema>) {
    const validated = reconcileSchema.safeParse(data);
    if (!validated.success) return { error: "Geçersiz veri" };

    const { accountId, realBalance, description } = validated.data;

    try {
        // 1. Get current system balance
        const account = await prisma.account.findUnique({
            where: { id: accountId },
            include: {
                financialMovements: { select: { amount: true, type: true } },
            },
        });

        if (!account) return { error: "Hesap bulunamadı" };

        const systemBalance = account.financialMovements.reduce((acc, mov) => {
            return mov.type === "IN" ? acc + Number(mov.amount) : acc - Number(mov.amount);
        }, 0);

        const difference = realBalance - systemBalance;

        if (difference === 0) return { success: true, message: "Bakiye zaten eşit." };

        // 2. Create correction movement
        const type = difference > 0 ? "IN" : "OUT";
        const amount = Math.abs(difference);

        await prisma.financialMovement.create({
            data: {
                accountId,
                type,
                amount,
                description: description || "Bakiye Düzeltme İşlemi",
                date: new Date(),
            },
        });

        revalidatePath("/finance");
        revalidatePath(`/finance/cash-banks/${accountId}`);
        return { success: true };
    } catch (error) {
        console.error("Reconcile failed:", error);
        return { error: "Bakiye eşitleme başarısız" };
    }
}

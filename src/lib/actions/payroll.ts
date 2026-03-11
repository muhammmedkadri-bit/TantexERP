"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";

const salaryPaymentSchema = z.object({
    employeeId: z.string().min(1, "Personel seçilmelidir"),
    amount: z.number().positive("Tutar pozitif olmalıdır"),
    period: z.string().min(1, "Dönem girilmelidir"),
    accountId: z.string().min(1, "Hesap seçilmelidir"),
    paymentDate: z.date(),
});

export async function paySalary(data: z.infer<typeof salaryPaymentSchema>) {
    try {
        const validatedFields = salaryPaymentSchema.safeParse(data);

        if (!validatedFields.success) {
            return {
                error: validatedFields.error.flatten().fieldErrors,
            };
        }

        const { employeeId, amount, period, accountId, paymentDate } = validatedFields.data;

        // Check for duplicate payment (same employee + period)
        const existingPayment = await prisma.salaryPayment.findFirst({
            where: {
                employeeId,
                period,
            },
        });

        if (existingPayment) {
            return {
                error: `Bu personel için ${period} dönemi maaşı zaten ödenmiş.`,
                duplicate: true
            };
        }

        // Atomic transaction: Create salary payment + financial movement
        const payment = await prisma.$transaction(async (tx) => {
            // Get employee details
            const employee = await tx.employee.findUnique({
                where: { id: employeeId },
            });

            if (!employee) {
                throw new Error("Personel bulunamadı");
            }

            // 1. Create SalaryPayment record
            const newPayment = await tx.salaryPayment.create({
                data: {
                    employeeId,
                    amount,
                    period,
                    paymentDate: paymentDate,
                    accountId,
                },
            });

            // 2. Create FinancialMovement (OUT)
            await tx.financialMovement.create({
                data: {
                    type: "OUT",
                    amount,
                    description: `Maaş Ödemesi - ${employee.name} - ${period}`,
                    date: paymentDate,
                    accountId,
                    contactId: null, // Salary payments don't have a contact
                },
            });

            return newPayment;
        });

        revalidatePath("/expenses/general");
        revalidatePath("/cash");
        return { success: true, data: serialize(payment) };
    } catch (error) {
        console.error("Failed to pay salary - FULL ERROR:", error);
        console.error("Error stack:", (error as Error).stack);
        return { error: `Maaş ödemesi yapılamadı: ${(error as Error).message}` };
    }
}

export async function getSalaryPayments() {
    try {
        const payments = await prisma.salaryPayment.findMany({
            include: {
                employee: {
                    select: {
                        id: true,
                        name: true,
                        position: true,
                        salary: true,
                    },
                },
                account: {
                    select: {
                        id: true,
                        name: true,
                        type: true,
                    },
                },
            },
            orderBy: {
                paymentDate: "desc",
            },
        });

        return serialize(payments);
    } catch (error) {
        console.error("Failed to fetch salary payments:", error);
        return serialize([]);
    }
}

export async function getEmployeePaymentStatus(period: string) {
    try {
        // Get all active employees with their payment status for the given period
        const employees = await prisma.employee.findMany({
            where: { status: "ACTIVE" },
            include: {
                salaryPayments: {
                    where: { period },
                    select: {
                        id: true,
                        amount: true,
                        paymentDate: true,
                    },
                },
            },
            orderBy: { name: "asc" },
        });

        // Transform to include isPaid flag
        const employeesWithStatus = employees.map((employee) => ({
            ...employee,
            isPaid: employee.salaryPayments.length > 0,
            lastPayment: employee.salaryPayments[0] || null,
        }));

        return serialize(employeesWithStatus);
    } catch (error) {
        console.error("Failed to fetch employee payment status:", error);
        return serialize([]);
    }
}

export async function deleteSalaryPayment(id: string) {
    try {
        // Get payment details first
        const payment = await prisma.salaryPayment.findUnique({
            where: { id },
            include: {
                employee: true,
            },
        });

        if (!payment) {
            return { error: "Ödeme bulunamadı" };
        }

        // Atomic transaction: Delete payment + reverse financial movement
        await prisma.$transaction(async (tx) => {
            // 1. Delete the salary payment
            await tx.salaryPayment.delete({
                where: { id },
            });

            // 2. Create reverse FinancialMovement (IN to cancel the OUT)
            await tx.financialMovement.create({
                data: {
                    type: "IN",
                    amount: payment.amount,
                    description: `Maaş İptali - ${payment.employee.name} - ${payment.period}`,
                    date: new Date(),
                    accountId: payment.accountId,
                    contactId: null, // Salary payments don't have a contact
                },
            });
        });

        revalidatePath("/expenses/general");
        revalidatePath("/cash");
        return { success: true };
    } catch (error) {
        console.error("Failed to delete salary payment:", error);
        return { error: "Ödeme silinemedi. Lütfen tekrar deneyin." };
    }
}

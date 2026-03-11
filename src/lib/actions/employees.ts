"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serialize } from "@/lib/utils/serialize";
import { EmployeeStatus } from "@prisma/client";

const employeeSchema = z.object({
    name: z.string().min(2, "İsim en az 2 karakter olmalıdır"),
    position: z.string().min(2, "Pozisyon en az 2 karakter olmalıdır"),
    salary: z.number().positive("Maaş pozitif olmalıdır"),
    iban: z.string().optional(),
    icon: z.string().optional().nullable(),
    startDate: z.date(),
});

const updateEmployeeSchema = employeeSchema.extend({
    id: z.string(),
    status: z.nativeEnum(EmployeeStatus).optional(),
    endDate: z.date().optional(),
});

export async function createEmployee(data: z.infer<typeof employeeSchema>) {
    try {
        const validatedFields = employeeSchema.safeParse(data);

        if (!validatedFields.success) {
            return {
                error: validatedFields.error.flatten().fieldErrors,
            };
        }

        const employee = await prisma.employee.create({
            data: {
                ...validatedFields.data,
                status: "ACTIVE",
            },
        });

        revalidatePath("/expenses/general");
        return { success: true, data: serialize(employee) };
    } catch (error) {
        console.error("Failed to create employee:", error);
        return { error: "Personel oluşturulamadı. Lütfen tekrar deneyin." };
    }
}

export async function getEmployees(status?: EmployeeStatus) {
    try {
        const employees = await prisma.employee.findMany({
            where: status ? { status } : undefined,
            include: {
                salaryPayments: {
                    select: {
                        id: true,
                        amount: true,
                        period: true,
                        paymentDate: true,
                    },
                    orderBy: {
                        paymentDate: "desc",
                    },
                    take: 5, // Last 5 payments
                },
            },
            orderBy: [
                { status: "asc" }, // ACTIVE first
                { name: "asc" },
            ],
        });

        return serialize(employees);
    } catch (error) {
        console.error("Failed to fetch employees:", error);
        return serialize([]);
    }
}

export async function updateEmployee(data: z.infer<typeof updateEmployeeSchema>) {
    try {
        const validatedFields = updateEmployeeSchema.safeParse(data);

        if (!validatedFields.success) {
            return {
                error: validatedFields.error.flatten().fieldErrors,
            };
        }

        const { id, ...updateData } = validatedFields.data;

        const employee = await prisma.employee.update({
            where: { id },
            data: updateData,
        });

        revalidatePath("/expenses/general");
        return { success: true, data: serialize(employee) };
    } catch (error) {
        console.error("Failed to update employee:", error);
        return { error: "Personel güncellenemedi. Lütfen tekrar deneyin." };
    }
}

export async function deleteEmployee(id: string) {
    try {
        // Soft delete: Set status to LEFT and endDate to now
        const employee = await prisma.employee.update({
            where: { id },
            data: {
                status: "LEFT",
                endDate: new Date(),
            },
        });

        revalidatePath("/expenses/general");
        return { success: true, data: serialize(employee) };
    } catch (error) {
        console.error("Failed to delete employee:", error);
        return { error: "Personel silinemedi. Lütfen tekrar deneyin." };
    }
}

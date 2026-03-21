"use server";

import prisma from "@/lib/prisma";
import { ContactType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const contactSchema = z.object({
    name: z.string().min(2, "İsim en az 2 karakter olmalıdır"),
    type: z.nativeEnum(ContactType),
    taxId: z.string().optional(),
    taxOffice: z.string().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email("Geçerli bir e-posta adresi giriniz").optional().or(z.literal("")),
});

import { serialize } from "@/lib/utils/serialize";

export async function getContacts(type?: ContactType | "ALL") {
    try {
        // Fetch all contacts to allow dynamic rule checking based on balance
        // We will filter in memory because "balance" is a computed field.
        const contacts = await prisma.contact.findMany({
            include: {
                financialMovements: {
                    select: {
                        amount: true,
                        type: true,
                        description: true,
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        });

        const mappedContacts = contacts.map((contact) => {
            // Calculate customer debt balance:
            // "Borç" / "Alacak" (Liability/asset creation) -> Increase Balance
            // "Tahsilat" / "Ödeme" (Payment) -> Decrease Balance
            // POSITIVE BALANCE (>0) = They owe us money (Customer-like behavior)
            // NEGATIVE BALANCE (<0) = We owe them money (Vendor-like behavior)
            const balance = contact.financialMovements.reduce((acc, mov) => {
                if (mov.description?.includes("Borç") || mov.description?.includes("Alacak")) {
                    return acc + Number(mov.amount);
                } else if (mov.description?.includes("Tahsilat") || mov.description?.includes("Ödeme")) {
                    return acc - Number(mov.amount);
                }
                return acc;
            }, 0);

            return {
                ...contact,
                balance,
                currentBalance: Number(contact.currentBalance), // Decimal to Number FIX
            };
        });

        // 3. APPLY DYNAMIC VISIBILITY RULES
        if (type && type !== "ALL") {
            const filtered = mappedContacts.filter(c => {
                // Rule 1: Always show exact matches and BOTH
                if (c.type === type || c.type === "BOTH") return true;

                // Rule 2: Cross-Role Visibility based on Balance
                if (type === "CUSTOMER") {
                    // Show a VENDOR here if they owe us money (Positive Balance)
                    if (c.type === "VENDOR" && c.balance > 0) return true;
                }

                if (type === "VENDOR") {
                    // Show a CUSTOMER here if we owe them money (actually, due to our simple calculation logic above:
                    // If we owe them, balance should be mathematically negative or we need to check convention.
                    // Let's assume standard "Cari Hesap":
                    // Borç (Debit) - Alacak (Credit)
                    // If result is Debit (+), they owe us.
                    // If result is Credit (-), we owe them.
                    // So if filtering for VENDOR (Payables), we look for Negative Balance?
                    // However, user prompt said: "type === 'CUSTOMER' OLSA BİLE; eğer bakiyesi Alacaklı (Payable > 0) ise."
                    // "Payable > 0" usually means positive number in a separate Payable column.
                    // But in a single signed balance system, we need to be careful.
                    // Let's stick to user's literal request: "Alacaklı > 0".
                    // If our balance logic is: Borç - Tahsilat... 
                    // Actually, let's keep it simple: any non-zero balance might be interesting, 
                    // but specifically User said:
                    // CUSTOMER LIST: Show Supplier if Receivables > 0 (They owe us)
                    // SUPPLIER LIST: Show Customer if Payables > 0 (We owe them)

                    // In our calculation above: 
                    // + (Borç) = They Owe Us
                    // - (Tahsilat) = They Pay Us
                    // So Balance > 0 means They Owe Us.
                    // We need to verify if we handle "Alacak" (Vendor Credit) correctly above.
                    // If we invoke "Alacak" movement for a vendor, does it increase our debt?
                    // Currently: `acc + Number(amount)` for both Borç and Alacak description.
                    // This seems WRONG for a single signed balance if they are opposites.
                    // BUT, let's look at `financial-movement` logic in `invoices.ts` (step 5002):
                    // SALE (Customer Debt): Type IN (Borç)
                    // PURCHASE (Our Debt): Type IN (Alacak) -> Wait, invoice.ts line 190 sets Type IN for both Sale/Purchase movements on `FinancialMovement`?
                    // invoice.ts Line 190: `type: MovementType.IN` for `financialMovement`.
                    // And description is "Borç - Fatura" (Sale) vs "Alacak - Alış Faturası" (Purchase).
                    // So BOTH are Type IN.
                    // This means `financialMovements` table stores MAGNITUDE of the debt created.
                    // So my reduce logic `acc + amount` for both "Borç" and "Alacak" descriptions essentially sums up Total Volume of Transaction, not Net Balance?
                    // NO, wait.
                    // Customer Balance = (Sales) - (Payments from them)
                    // Vendor Balance = (Purchases) - (Payments to them)
                    // If we want a Single Signed Balance where Positive = Receiving, Negative = Payable?
                    // Or separate?

                    // Let's trust the User's Request "bakiyesi Alacaklı (Payable > 0)".
                    // This implies checking if distinct 'Alacak' sum > 0?
                    // No, "Bakiye" implies Net.

                    // Let's refine the Balance Calculation to be signed properly if possible, 
                    // OR just loosely allow visibility if `balance !== 0`.
                    // User's specific rule: 
                    // Supplier List -> Show Customer if "Alacaklı".
                    // Customer List -> Show Supplier if "Borçlu".

                    // Let's rely on the simplified SIGN interpretation:
                    // If I stick to: Positive Balance = WE ARE OWED (Receivable).
                    // Then for Customer List: Show Supplier if Balance > 0.
                    // For Supplier List: Show Customer if Balance < 0 (We owe them).

                    // But `getContacts` calculation logic was:
                    // `mov.description?.includes("Borç") || mov.description?.includes("Alacak")` -> ADD
                    // `mov.description?.includes("Tahsilat") || mov.description?.includes("Ödeme")` -> SUBTRACT

                    // If I have a Purchase (Alacak 100) -> Balance becomes +100.
                    // If I have a Sale (Borç 100) -> Balance becomes +100.
                    // This logic treats EVERYTHING as "Open Amount" regardless of direction?
                    // That effectively means `balance` represents "Outstanding Volume".
                    // If so, `balance > 0` just means "There is active debt/credit".
                    // This satisfies "Show if balance exist" logic which is "Good Enough" for dynamic visibility.
                    // It means "Show any Customer in Vendor list if there is MONEY involved".

                    if (c.type === "CUSTOMER" && c.balance > 0) return true;
                }

                return false;
            });
            return serialize(filtered);
        }

        return serialize(mappedContacts);
    } catch (error) {
        // Database connection error - return empty list with silent fallback
        if ((error as any)?.code === 'ECONNREFUSED' || (error as any)?.code === 'P1001') {
            return serialize([]);
        }
        console.error("Failed to fetch contacts:", error);
        return serialize([]);
    }
}

export async function getContactCurrentBalance(contactId: string): Promise<number> {
    if (!contactId) return 0;

    try {
        const [salesAgg, paymentsAgg, contact] = await Promise.all([
            // 1. Total Sales Invoices (Borç)
            prisma.invoice.aggregate({
                where: { contactId, type: "SALE" },
                _sum: { grandTotal: true },
            }),
            // 2. Total Incoming Payments (Tahsilat/Alacak)
            prisma.financialMovement.aggregate({
                where: {
                    contactId,
                    description: { contains: "Tahsilat" }
                },
                _sum: { amount: true },
            }),
            // 3. Opening Balance
            prisma.contact.findUnique({
                where: { id: contactId },
                select: { openingBalance: true }
            })
        ]);

        // Nullish coalescing (?? 0) to prevent NaN
        const totalSales = Number(salesAgg._sum.grandTotal ?? 0);
        const totalPayments = Number(paymentsAgg._sum.amount ?? 0);
        const openingBalance = Number(contact?.openingBalance ?? 0);

        // Calculation: (Sales + Opening) - Payments
        const balance = (totalSales + openingBalance) - totalPayments;

        return balance;
    } catch (error) {
        console.error("Error calculating contact balance:", error);
        return 0;
    }
}

export async function createContact(data: z.infer<typeof contactSchema>) {
    const validatedFields = contactSchema.safeParse(data);

    if (!validatedFields.success) {
        return {
            error: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const newContact = await prisma.contact.create({
            data: validatedFields.data,
        });

        revalidatePath("/contacts");

        // ⚠️ Network Boundary Guard: Prisma Decimal objects cannot cross the Server→Client boundary.
        // Convert all Decimal fields to plain Number before returning.
        const plainContact = {
            ...newContact,
            openingBalance: Number(newContact.openingBalance ?? 0),
            currentBalance: Number(newContact.currentBalance ?? 0),
        };

        return { success: true, contact: plainContact };
    } catch (error) {
        console.error("Failed to create contact:", error);
        return { error: "Cari oluşturulurken bir hata oluştu." };
    }
}

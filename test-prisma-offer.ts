import prisma from "./src/lib/prisma";

async function testOfferCreation() {
    try {
        const result = await prisma.offer.create({
            data: {
                offerNumber: "TEST-123",
                contactId: "cmkvq5uqa0000wm7mvyl0uyag", // From network log
                date: new Date(),
                validUntil: new Date("2026-03-03"),
                currency: "TRY",
                paymentTerms: "0",
                subTotal: 120,
                taxTotal: 24,
                grandTotal: 144,
                notes: "Test note",
                items: {
                    create: [{
                        productId: "cmkvq6hl00002wm7mcx3ftjdc",
                        quantity: 1,
                        unitPrice: 120,
                        taxRate: 20,
                        taxAmount: 24,
                        totalAmount: 144,
                    }]
                }
            }
        });

        console.log("✅ SUCCESS! Offer created:", result.id);
        process.exit(0);
    } catch (error) {
        console.error("❌ FAILED! Error:", error);
        process.exit(1);
    }
}

testOfferCreation();

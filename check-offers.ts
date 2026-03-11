import prisma from "./src/lib/prisma";

async function checkOffers() {
    try {
        const offers = await prisma.offer.findMany({
            orderBy: { createdAt: "desc" },
            take: 5,
        });

        console.log(`Found ${offers.length} offers in database:`);
        offers.forEach((offer, idx) => {
            console.log(`${idx + 1}. ${offer.offerNumber} - ${offer.contactId} - ${offer.createdAt}`);
        });

        process.exit(0);
    } catch (error) {
        console.error("Error checking offers:", error);
        process.exit(1);
    }
}

checkOffers();


import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const warehouses = await prisma.warehouse.count()
    const products = await prisma.product.count()
    const contacts = await prisma.contact.count()

    console.log(JSON.stringify({ warehouses, products, contacts }))
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect()
    })

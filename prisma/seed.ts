import { PrismaClient, ContactType, StockMovementType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Starting seed...')

    // 1. Clean existing data (Optional if using force-reset, but good for safety)
    try {
        await prisma.stockMovement.deleteMany()
        await prisma.warehouseStock.deleteMany()
        await prisma.invoiceItem.deleteMany()
        await prisma.invoice.deleteMany()
        await prisma.product.deleteMany()
        await prisma.contact.deleteMany()
        await prisma.warehouse.deleteMany()
        console.log('🧹 Cleaned database')
    } catch (e) {
        console.log('⚠️ Database might be empty or clean failed, proceeding...')
    }

    // 2. Create Warehouse
    const warehouse = await prisma.warehouse.create({
        data: {
            name: 'Ana Depo',
            address: 'Merkez Mahallesi, İstanbul',
        }
    })
    console.log(`📦 Created Warehouse: ${warehouse.name}`)

    // 3. Create Contacts
    const customer = await prisma.contact.create({
        data: {
            name: 'Ahmet Yılmaz (Müşteri)',
            type: ContactType.CUSTOMER,
            email: 'ahmet@example.com',
            phone: '05551112233',
            address: 'İstanbul'
        }
    })

    const supplier = await prisma.contact.create({
        data: {
            name: 'Tekstil Dünyası A.Ş. (Tedarikçi)',
            type: ContactType.VENDOR,
            email: 'info@tekstil.com',
            taxId: '1234567890',
            taxOffice: 'Maslak'
        }
    })
    console.log(`👥 Created Contacts: ${customer.name}, ${supplier.name}`)

    // 4. Create Products
    const productsData = [
        {
            name: 'Erkek T-Shirt (Basic)',
            sku: 'TSH-001',
            barcode: '8690000000001',
            purchasePrice: 150,
            sellingPrice: 350,
            taxRate: 20,
            unit: 'Adet',
            stock: 100 // Initial stock
        },
        {
            name: 'Kot Pantolon (Slim Fit)',
            sku: 'PNT-023',
            barcode: '8690000000002',
            purchasePrice: 400,
            sellingPrice: 950,
            taxRate: 20,
            unit: 'Adet',
            stock: 50
        }
    ]

    for (const p of productsData) {
        const product = await prisma.product.create({
            data: {
                name: p.name,
                sku: p.sku,
                barcode: p.barcode,
                purchasePrice: p.purchasePrice,
                sellingPrice: p.sellingPrice,
                taxRate: p.taxRate,
                unit: p.unit,
                stock: p.stock // General stock
            }
        })

        // 5. Initial Stock Movement & Warehouse Stock
        if (p.stock > 0) {
            // Warehouse Entry
            await prisma.warehouseStock.create({
                data: {
                    productId: product.id,
                    warehouseId: warehouse.id,
                    quantity: p.stock
                }
            })

            // Movement Log
            await prisma.stockMovement.create({
                data: {
                    type: StockMovementType.OPENING,
                    quantity: p.stock,
                    productId: product.id,
                    warehouseId: warehouse.id,
                    description: 'Açılış Sayımı'
                }
            })
        }
        console.log(`👕 Created Product: ${product.name} (${p.stock} adet)`)
    }

    console.log('✅ Seeding completed successfully.')
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })

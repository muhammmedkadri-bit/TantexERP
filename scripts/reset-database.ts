import "dotenv/config";
import prisma from "../src/lib/prisma";

async function resetDatabase() {
    console.log("🗑️  Veritabanı sıfırlanıyor...\n");

    try {
        // Delete in correct order (child tables first due to foreign keys)
        console.log("1️⃣  Teklif kalemleri siliniyor...");
        await prisma.offerItem.deleteMany({});

        console.log("2️⃣  Teklifler siliniyor...");
        await prisma.offer.deleteMany({});

        console.log("3️⃣  Fiyat listesi kalemleri siliniyor...");
        await prisma.priceListItem.deleteMany({});

        console.log("4️⃣  Fiyat listeleri siliniyor...");
        await prisma.priceList.deleteMany({});

        console.log("5️⃣  Fatura kalemleri siliniyor...");
        await prisma.invoiceItem.deleteMany({});

        console.log("6️⃣  Faturalar siliniyor...");
        await prisma.invoice.deleteMany({});

        console.log("7️⃣  Stok transferleri siliniyor...");
        await prisma.stockTransferItem.deleteMany({});
        await prisma.stockTransfer.deleteMany({});

        console.log("8️⃣  Stok hareketleri siliniyor...");
        await prisma.stockMovement.deleteMany({});

        console.log("9️⃣  Finansal hareketler siliniyor...");
        await prisma.financialMovement.deleteMany({});

        console.log("🔟  Maaş ödemeleri siliniyor...");
        await prisma.salaryPayment.deleteMany({});

        console.log("1️⃣1️⃣  Giderler siliniyor...");
        await prisma.expense.deleteMany({});

        console.log("1️⃣2️⃣  Çalışanlar siliniyor...");
        await prisma.employee.deleteMany({});

        console.log("1️⃣3️⃣  Depo stokları siliniyor...");
        await prisma.warehouseStock.deleteMany({});

        console.log("1️⃣4️⃣  Ürünler siliniyor...");
        await prisma.product.deleteMany({});

        console.log("1️⃣5️⃣  Cariler siliniyor...");
        await prisma.contact.deleteMany({});

        console.log("1️⃣6️⃣  Hesaplar siliniyor...");
        await prisma.account.deleteMany({});

        console.log("1️⃣7️⃣  Depolar siliniyor...");
        await prisma.warehouse.deleteMany({});

        console.log("\n✅ Tüm veriler başarıyla silindi!");

        // Create fresh test data
        console.log("\n📦 Test verileri oluşturuluyor...\n");

        // 1. Warehouse
        console.log("🏢 Depo oluşturuluyor...");
        const warehouse = await prisma.warehouse.create({
            data: {
                id: "default-warehouse",
                name: "Ana Depo",
                address: "İstanbul",
                isDefault: true,
            },
        });

        // 2. Account
        console.log("💰 Kasa hesabı oluşturuluyor...");
        const account = await prisma.account.create({
            data: {
                id: "default-account",
                name: "Ana Kasa",
                type: "CASH",
                currency: "TRY",
            },
        });

        // 3. Contacts
        console.log("👥 Cariler oluşturuluyor...");
        const contact1 = await prisma.contact.create({
            data: {
                name: "Muhammed Kadri Yanlıç",
                type: "CUSTOMER",
                email: "kadriyanlic@gmail.com",
                phone: "+90 555 123 4567",
                address: "İstanbul, Türkiye",
            },
        });

        const contact2 = await prisma.contact.create({
            data: {
                name: "Test Tedarikçi",
                type: "VENDOR",
                email: "tedarikci@test.com",
                phone: "+90 555 987 6543",
            },
        });

        // 4. Products
        console.log("📦 Ürünler oluşturuluyor...");
        const product1 = await prisma.product.create({
            data: {
                sku: "TEST-001",
                name: "Test Ürün",
                sellingPrice: 120,
                purchasePrice: 80,
                taxRate: 20,
                stock: 100,
                unit: "Adet",
            },
        });

        const product2 = await prisma.product.create({
            data: {
                sku: "TEST-002",
                name: "Premium Ürün",
                sellingPrice: 250,
                purchasePrice: 150,
                taxRate: 20,
                stock: 50,
                unit: "Adet",
            },
        });

        // 5. Price List
        console.log("💵 Fiyat listesi oluşturuluyor...");
        const priceList = await prisma.priceList.create({
            data: {
                name: "Test Fiyat Listesi",
                type: "DYNAMIC",
                adjustmentRate: 10, // %10 artış
                isDefault: true,
                isActive: true,
            },
        });

        console.log("\n✅ Test verileri başarıyla oluşturuldu!");
        console.log("\n📊 Özet:");
        console.log(`   • ${warehouse.name} deposu`);
        console.log(`   • ${account.name} hesabı`);
        console.log(`   • 2 cari (${contact1.name}, ${contact2.name})`);
        console.log(`   • 2 ürün (${product1.name}, ${product2.name})`);
        console.log(`   • 1 fiyat listesi (${priceList.name})`);
        console.log("\n🚀 Artık teklif oluşturabilirsiniz!\n");

    } catch (error) {
        console.error("\n❌ Hata oluştu:", error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

resetDatabase()
    .catch((error) => {
        console.error("Fatal error:", error);
        process.exit(1);
    });

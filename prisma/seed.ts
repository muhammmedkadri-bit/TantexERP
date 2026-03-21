import prisma from '../src/lib/prisma';


async function main() {
  console.log('🌱 Bismillah! Seeding TantexERP Database...');

  // 1. Core Warehouses (Merkez Depo)
  const defaultWarehouse = await prisma.warehouse.upsert({
    where: { id: 'default_warehouse_01' },
    update: {},
    create: {
      id: 'default_warehouse_01',
      name: 'Merkez Depo',
      isDefault: true,
      address: 'Güneşli, Bağcılar / İstanbul',
    },
  });
  console.log(`✅ Depo oluşturuldu: ${defaultWarehouse.name}`);

  // 2. Core Accounts (Merkez Kasa & Merkez Banka)
  const defaultCashAccount = await prisma.account.upsert({
    where: { id: 'default_cash_01' },
    update: {},
    create: {
      id: 'default_cash_01',
      name: 'Merkez Kasa',
      type: 'CASH',
      currency: 'TRY',
      balance: 0.0,
    },
  });
  console.log(`✅ Kasa oluşturuldu: ${defaultCashAccount.name}`);

  // 3. System Settings (Şirket Ayarları)
  // Assuming there's only one master settings row.
  const defaultSettings = await prisma.settings.upsert({
    where: { id: 'default_settings_01' },
    update: {},
    create: {
      id: 'default_settings_01',
      companyName: 'TantexERP',
      currency: 'TRY',
    },
  });
  console.log(`✅ Ayarlar yapılandırıldı: ${defaultSettings.companyName}`);

  console.log('🚀 Seed başarıyla tamamlandı, sistem kullanıma hazır!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ SEED HATASI:', e);
    await prisma.$disconnect();
    process.exit(1);
  });

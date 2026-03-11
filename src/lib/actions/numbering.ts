"use server";

import prisma from "@/lib/prisma";

export async function generateNextDocumentNumber(type: "INVOICE" | "OFFER") {
    return await prisma.$transaction(async (tx) => {
        const defaultPrefix = type === "INVOICE" ? "FAT" : "TEK";
        const currentYear = new Date().getFullYear().toString();

        // 1. AUTO-HEAL: Veritabanındaki GERÇEK en yüksek numarayı bul
        // (Seed dosyasıyla veya manuel yolla eklenmiş kayıtlarla çakışmayı önler)
        let maxSeqFromDB = 0;
        if (type === "OFFER") {
            const lastOffer = await tx.offer.findFirst({
                where: { offerNumber: { startsWith: `${defaultPrefix}${currentYear}` } },
                orderBy: { offerNumber: "desc" }
            });
            if (lastOffer?.offerNumber) {
                const numPart = lastOffer.offerNumber.replace(`${defaultPrefix}${currentYear}`, "");
                maxSeqFromDB = parseInt(numPart, 10) || 0;
            }
        } else {
            const lastInvoice = await tx.invoice.findFirst({
                where: { invoiceNumber: { startsWith: `${defaultPrefix}${currentYear}` } },
                orderBy: { invoiceNumber: "desc" }
            });
            if (lastInvoice?.invoiceNumber) {
                const numPart = lastInvoice.invoiceNumber.replace(`${defaultPrefix}${currentYear}`, "");
                maxSeqFromDB = parseInt(numPart, 10) || 0;
            }
        }

        // 2. Ayarı bul ve senkronize et
        let setting = await tx.documentSetting.findUnique({ where: { type } });
        let nextSequence = 1;

        if (!setting) {
            // Hiç ayar yoksa db'deki max'ın 1 fazlasını yarat
            nextSequence = maxSeqFromDB + 1;
            setting = await tx.documentSetting.create({
                data: { type, prefix: defaultPrefix, sequence: nextSequence }
            });
        } else {
            // Ayar varsa, ayar ile maxDB'nin 1 fazlası arasında hangisi büyükse onu al
            nextSequence = Math.max(setting.sequence + 1, maxSeqFromDB + 1);
            setting = await tx.documentSetting.update({
                where: { type },
                data: { sequence: nextSequence }
            });
        }

        // 3. Formatı oluştur: PREFIX + YYYY + 00000X (6 Hane)
        const paddedSequence = setting.sequence.toString().padStart(6, "0");
        return `${setting.prefix}${currentYear}${paddedSequence}`;
    });
}

/**
 * SADECE OKUYAN (READ-ONLY) ÖNİZLEME MOTORU
 * Bir sonraki belge numarasını veritabanını değiştirmeden döndürür.
 * (Auto-Heal senkronizasyonu dahil)
 */
export async function previewNextDocumentNumber(type: "INVOICE" | "OFFER") {
    const defaultPrefix = type === "INVOICE" ? "FAT" : "TEK";
    const currentYear = new Date().getFullYear().toString();

    let maxSeqFromDB = 0;
    if (type === "OFFER") {
        const lastOffer = await prisma.offer.findFirst({
            where: { offerNumber: { startsWith: `${defaultPrefix}${currentYear}` } },
            orderBy: { offerNumber: "desc" }
        });
        if (lastOffer?.offerNumber) {
            const numPart = lastOffer.offerNumber.replace(`${defaultPrefix}${currentYear}`, "");
            maxSeqFromDB = parseInt(numPart, 10) || 0;
        }
    } else {
        const lastInvoice = await prisma.invoice.findFirst({
            where: { invoiceNumber: { startsWith: `${defaultPrefix}${currentYear}` } },
            orderBy: { invoiceNumber: "desc" }
        });
        if (lastInvoice?.invoiceNumber) {
            const numPart = lastInvoice.invoiceNumber.replace(`${defaultPrefix}${currentYear}`, "");
            maxSeqFromDB = parseInt(numPart, 10) || 0;
        }
    }

    const setting = await prisma.documentSetting.findUnique({ where: { type } });
    const prefix = setting?.prefix || defaultPrefix;

    let nextSequence = 1;
    if (setting) {
        nextSequence = Math.max(setting.sequence + 1, maxSeqFromDB + 1);
    } else {
        nextSequence = maxSeqFromDB + 1;
    }

    const paddedSequence = nextSequence.toString().padStart(6, "0");
    return `${prefix}${currentYear}${paddedSequence}`;
}

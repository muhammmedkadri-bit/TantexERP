/*
  Warnings:

  - The `status` column on the `Invoice` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PAID', 'UNPAID', 'CANCELLED', 'PARTIAL');

-- CreateEnum
CREATE TYPE "MovementStatus" AS ENUM ('ACTIVE', 'CANCELLED', 'REVERSAL');

-- DropForeignKey
ALTER TABLE "InvoiceItem" DROP CONSTRAINT "InvoiceItem_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "InvoiceItem" DROP CONSTRAINT "InvoiceItem_warehouseId_fkey";

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "icon" TEXT DEFAULT 'tag';

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "city" TEXT,
ADD COLUMN     "currentBalance" DECIMAL(19,4) NOT NULL DEFAULT 0,
ADD COLUMN     "district" TEXT;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "icon" TEXT DEFAULT 'user';

-- AlterTable
ALTER TABLE "FinancialMovement" ADD COLUMN     "status" "MovementStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "accountId" TEXT,
ADD COLUMN     "eInvoiceSequence" TEXT,
ADD COLUMN     "eInvoiceSeries" TEXT,
ADD COLUMN     "generalDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "generalDiscountType" TEXT NOT NULL DEFAULT 'PERCENT',
ADD COLUMN     "orderDate" TIMESTAMP(3),
ADD COLUMN     "orderNo" TEXT,
ADD COLUMN     "priceListId" TEXT,
ADD COLUMN     "stockStatus" TEXT NOT NULL DEFAULT 'FULL',
ADD COLUMN     "tevkifatAmount" DECIMAL(19,4) NOT NULL DEFAULT 0,
ADD COLUMN     "tevkifatRate" INTEGER DEFAULT 0,
DROP COLUMN "status",
ADD COLUMN     "status" "PaymentStatus" NOT NULL DEFAULT 'UNPAID';

-- AlterTable
ALTER TABLE "InvoiceItem" ADD COLUMN     "description" TEXT,
ADD COLUMN     "oiv" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "oivType" TEXT NOT NULL DEFAULT 'PERCENT',
ADD COLUMN     "otv" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "otvType" TEXT NOT NULL DEFAULT 'PERCENT',
ALTER COLUMN "warehouseId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Offer" ADD COLUMN     "personnelId" TEXT,
ADD COLUMN     "salesCategoryId" TEXT;

-- AlterTable
ALTER TABLE "OfferItem" ADD COLUMN     "description" TEXT,
ADD COLUMN     "oiv" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "oivType" TEXT NOT NULL DEFAULT 'PERCENT',
ADD COLUMN     "otv" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "otvType" TEXT NOT NULL DEFAULT 'PERCENT';

-- AlterTable
ALTER TABLE "Warehouse" ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "DiscountPreset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "percentage" DECIMAL(5,2) NOT NULL,
    "percentage2" DECIMAL(5,2),
    "percentage3" DECIMAL(5,2),
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "contactId" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscountPreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentSetting" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "prefix" TEXT NOT NULL DEFAULT 'FAT',
    "sequence" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DocumentSetting_type_key" ON "DocumentSetting"("type");

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_salesCategoryId_fkey" FOREIGN KEY ("salesCategoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscountPreset" ADD CONSTRAINT "DiscountPreset_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

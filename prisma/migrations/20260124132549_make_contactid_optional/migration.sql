-- DropForeignKey
ALTER TABLE "FinancialMovement" DROP CONSTRAINT "FinancialMovement_contactId_fkey";

-- AlterTable
ALTER TABLE "FinancialMovement" ALTER COLUMN "contactId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "FinancialMovement" ADD CONSTRAINT "FinancialMovement_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

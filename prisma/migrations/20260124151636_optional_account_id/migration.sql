-- DropForeignKey
ALTER TABLE "FinancialMovement" DROP CONSTRAINT "FinancialMovement_accountId_fkey";

-- AlterTable
ALTER TABLE "FinancialMovement" ALTER COLUMN "accountId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "FinancialMovement" ADD CONSTRAINT "FinancialMovement_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

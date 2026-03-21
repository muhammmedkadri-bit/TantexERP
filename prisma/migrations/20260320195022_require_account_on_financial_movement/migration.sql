/*
  Warnings:

  - Made the column `accountId` on table `FinancialMovement` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "FinancialMovement" DROP CONSTRAINT "FinancialMovement_accountId_fkey";

-- AlterTable
ALTER TABLE "FinancialMovement" ALTER COLUMN "accountId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "FinancialMovement" ADD CONSTRAINT "FinancialMovement_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

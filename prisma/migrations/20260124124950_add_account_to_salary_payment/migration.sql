/*
  Warnings:

  - You are about to drop the column `date` on the `SalaryPayment` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "SalaryPayment" DROP COLUMN "date",
ADD COLUMN     "paymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

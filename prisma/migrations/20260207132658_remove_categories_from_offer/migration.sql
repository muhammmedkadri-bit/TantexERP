/*
  Warnings:

  - You are about to drop the column `personnelId` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `salesCategoryId` on the `Offer` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Offer" DROP CONSTRAINT "Offer_personnelId_fkey";

-- DropForeignKey
ALTER TABLE "Offer" DROP CONSTRAINT "Offer_salesCategoryId_fkey";

-- AlterTable
ALTER TABLE "Offer" DROP COLUMN "personnelId",
DROP COLUMN "salesCategoryId";

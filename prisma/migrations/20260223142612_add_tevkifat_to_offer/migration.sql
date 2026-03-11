-- AlterTable
ALTER TABLE "Offer" ADD COLUMN     "tevkifatAmount" DECIMAL(19,4) NOT NULL DEFAULT 0,
ADD COLUMN     "tevkifatRate" INTEGER DEFAULT 0;

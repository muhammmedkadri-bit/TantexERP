-- AlterTable
ALTER TABLE "Offer" ADD COLUMN     "generalDiscount" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "generalDiscountType" TEXT NOT NULL DEFAULT 'PERCENT';

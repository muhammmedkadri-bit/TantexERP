-- AlterTable
ALTER TABLE "Offer" ADD COLUMN     "personnelId" TEXT,
ADD COLUMN     "salesCategoryId" TEXT;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_salesCategoryId_fkey" FOREIGN KEY ("salesCategoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

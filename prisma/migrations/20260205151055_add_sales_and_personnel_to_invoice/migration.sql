-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "personnelId" TEXT,
ADD COLUMN     "salesCategoryId" TEXT;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_salesCategoryId_fkey" FOREIGN KEY ("salesCategoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

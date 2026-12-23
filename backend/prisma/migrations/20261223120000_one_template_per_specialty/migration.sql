-- DropIndex
DROP INDEX "Template_specialty_idx";

-- AlterTable
ALTER TABLE "Template" DROP COLUMN "archivedAt";

-- CreateIndex
CREATE UNIQUE INDEX "Template_specialty_key" ON "Template"("specialty");

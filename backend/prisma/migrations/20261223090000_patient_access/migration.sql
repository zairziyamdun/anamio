-- AlterTable
ALTER TABLE "Intake" ADD COLUMN     "bindTokenHash" TEXT,
ADD COLUMN     "linkTokenHash" TEXT;

-- AlterTable
ALTER TABLE "Patient" ADD COLUMN     "telegramChatId" TEXT;

-- CreateTable
CREATE TABLE "AccessCode" (
    "id" UUID NOT NULL,
    "intakeId" UUID NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "consumedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccessCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AccessCode_intakeId_createdAt_idx" ON "AccessCode"("intakeId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Intake_bindTokenHash_key" ON "Intake"("bindTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Intake_linkTokenHash_key" ON "Intake"("linkTokenHash");

-- AddForeignKey
ALTER TABLE "AccessCode" ADD CONSTRAINT "AccessCode_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "Intake"("id") ON DELETE CASCADE ON UPDATE CASCADE;

/*
  Warnings:

  - You are about to drop the column `ballJoints` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `frontBrakePads` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `frontShockAbsorbers` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `frontSprings` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `rearBrakePads` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `rearShockAbsorbers` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `rearSilentBlocks` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `rearSprings` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `silentBlocks` on the `DiagnosticCard` table. All the data in the column will be lost.
  - You are about to drop the column `steeringRack` on the `DiagnosticCard` table. All the data in the column will be lost.
  - The `recommendations` column on the `DiagnosticCard` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "DiagnosticCard" DROP COLUMN "ballJoints",
DROP COLUMN "frontBrakePads",
DROP COLUMN "frontShockAbsorbers",
DROP COLUMN "frontSprings",
DROP COLUMN "rearBrakePads",
DROP COLUMN "rearShockAbsorbers",
DROP COLUMN "rearSilentBlocks",
DROP COLUMN "rearSprings",
DROP COLUMN "silentBlocks",
DROP COLUMN "steeringRack",
DROP COLUMN "recommendations",
ADD COLUMN     "recommendations" TEXT[];

-- CreateTable
CREATE TABLE "InspectionItem" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InspectionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticResult" (
    "id" TEXT NOT NULL,
    "diagnosticCardId" TEXT NOT NULL,
    "inspectionItemId" TEXT NOT NULL,
    "status" "ConditionStatus" NOT NULL DEFAULT 'GREEN',
    "comment" TEXT,

    CONSTRAINT "DiagnosticResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InspectionItem_name_key" ON "InspectionItem"("name");

-- AddForeignKey
ALTER TABLE "DiagnosticResult" ADD CONSTRAINT "DiagnosticResult_diagnosticCardId_fkey" FOREIGN KEY ("diagnosticCardId") REFERENCES "DiagnosticCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticResult" ADD CONSTRAINT "DiagnosticResult_inspectionItemId_fkey" FOREIGN KEY ("inspectionItemId") REFERENCES "InspectionItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

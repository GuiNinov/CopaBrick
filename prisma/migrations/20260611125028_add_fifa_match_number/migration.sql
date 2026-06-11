/*
  Warnings:

  - A unique constraint covering the columns `[fifaMatchNumber]` on the table `Match` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Match" ADD COLUMN "fifaMatchNumber" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Match_fifaMatchNumber_key" ON "Match"("fifaMatchNumber");

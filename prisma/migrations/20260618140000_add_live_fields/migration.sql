-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "liveStatus" TEXT,
ADD COLUMN     "liveHomeScore" INTEGER,
ADD COLUMN     "liveAwayScore" INTEGER,
ADD COLUMN     "liveClock" TEXT,
ADD COLUMN     "liveUpdatedAt" TIMESTAMP(3);

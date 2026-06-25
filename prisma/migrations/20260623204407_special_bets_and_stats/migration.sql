-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "stats" JSONB;

-- CreateTable
CREATE TABLE "SpecialBet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "betType" TEXT NOT NULL,
    "team" TEXT NOT NULL,
    "value" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpecialBet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SpecialBet_userId_matchId_betType_team_key" ON "SpecialBet"("userId", "matchId", "betType", "team");

-- AddForeignKey
ALTER TABLE "SpecialBet" ADD CONSTRAINT "SpecialBet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpecialBet" ADD CONSTRAINT "SpecialBet_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

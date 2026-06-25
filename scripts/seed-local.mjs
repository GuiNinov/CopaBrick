// Popula o banco LOCAL com dados de teste para validar as Apostas Especiais.
// Uso (com o container local na porta 5434):
//   DATABASE_URL=postgresql://postgres:postgres@localhost:5434/bolao \
//   DIRECT_URL=postgresql://postgres:postgres@localhost:5434/bolao \
//   node scripts/seed-local.mjs

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const hash = await bcrypt.hash("123456", 10);

await prisma.specialBet.deleteMany();
await prisma.bet.deleteMany();
await prisma.match.deleteMany();
await prisma.user.deleteMany();

const gui = await prisma.user.create({
  data: { name: "Guilherme Ninov", email: "gui@brick.so", passwordHash: hash },
});
const ana = await prisma.user.create({
  data: { name: "Ana Silva", email: "ana@brick.so", passwordHash: hash },
});

const day = 24 * 60 * 60 * 1000;
const now = Date.now();

// Jogo aberto: dá para apostar (placar + especiais)
const aberto = await prisma.match.create({
  data: {
    fifaMatchNumber: 9001,
    homeTeam: "Brasil",
    awayTeam: "Argentina",
    stage: "Grupo C",
    round: 1,
    kickoff: new Date(now + 3 * day),
  },
});

// Jogo encerrado com estatísticas: valida a pontuação das especiais
const encerrado = await prisma.match.create({
  data: {
    fifaMatchNumber: 9002,
    homeTeam: "França",
    awayTeam: "Senegal",
    stage: "Grupo I",
    round: 1,
    kickoff: new Date(now - 1 * day),
    homeScore: 3,
    awayScore: 1,
    stats: {
      home: {
        corners: 5,
        shotsOnGoal: 6,
        yellowCards: 2,
        redCards: 0,
        fouls: 11,
        offsides: 1,
        saves: 3,
        possession: 61.2,
      },
      away: {
        corners: 2,
        shotsOnGoal: 3,
        yellowCards: 3,
        redCards: 1,
        fouls: 14,
        offsides: 2,
        saves: 5,
        possession: 38.8,
      },
    },
  },
});

// Apostas especiais do Gui no jogo encerrado: alguns acertos, alguns erros
await prisma.specialBet.createMany({
  data: [
    { userId: gui.id, matchId: encerrado.id, betType: "corners", team: "home", value: 5 }, // real 5 → +7
    { userId: gui.id, matchId: encerrado.id, betType: "corners", team: "away", value: 4 }, // real 2 → -1
    { userId: gui.id, matchId: encerrado.id, betType: "saves", team: "away", value: 5 }, // real 5 → +7
    { userId: gui.id, matchId: encerrado.id, betType: "possession", team: "home", value: null }, // real home>away → +7
    { userId: ana.id, matchId: encerrado.id, betType: "yellowCards", team: "away", value: 3 }, // real 3 → +7
    { userId: ana.id, matchId: encerrado.id, betType: "possession", team: "away", value: null }, // real away<home → -1
  ],
});

console.log("Seed local pronto:");
console.log(`  login: gui@brick.so / 123456  (e ana@brick.so / 123456)`);
console.log(`  jogo aberto:    ${aberto.homeTeam} x ${aberto.awayTeam} (${aberto.id})`);
console.log(`  jogo encerrado: ${encerrado.homeTeam} x ${encerrado.awayTeam} (${encerrado.id})`);
await prisma.$disconnect();

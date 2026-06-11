// Importa um backup JSON (usuários + apostas) para o banco atual.
//
// Uso:  node --env-file=.env scripts/import-backup.mjs backup.json
//
// O backup vem do export do banco antigo (ver README / migração Supabase):
// usuários são casados por email e apostas por (email, fifaMatchNumber),
// então rodar mais de uma vez não duplica nada.

import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const file = process.argv[2];
if (!file) {
  console.error("Uso: node scripts/import-backup.mjs <backup.json>");
  process.exit(1);
}

const { users = [], bets = [] } = JSON.parse(readFileSync(file, "utf8"));
const prisma = new PrismaClient();

let importedUsers = 0;
for (const u of users) {
  await prisma.user.upsert({
    where: { email: u.email },
    create: {
      name: u.name,
      email: u.email,
      passwordHash: u.passwordHash,
      createdAt: u.createdAt ? new Date(u.createdAt) : undefined,
    },
    update: {},
  });
  importedUsers++;
}

let importedBets = 0;
let skippedBets = 0;
for (const b of bets) {
  const user = await prisma.user.findUnique({ where: { email: b.email } });
  const match = b.fifaMatchNumber
    ? await prisma.match.findUnique({
        where: { fifaMatchNumber: b.fifaMatchNumber },
      })
    : null;
  if (!user || !match) {
    skippedBets++;
    continue;
  }
  await prisma.bet.upsert({
    where: { userId_matchId: { userId: user.id, matchId: match.id } },
    create: {
      userId: user.id,
      matchId: match.id,
      homeScore: b.homeScore,
      awayScore: b.awayScore,
    },
    update: { homeScore: b.homeScore, awayScore: b.awayScore },
  });
  importedBets++;
}

console.log(
  `Backup importado: ${importedUsers} usuários, ${importedBets} apostas (${skippedBets} puladas).`
);
await prisma.$disconnect();

// Importa/sincroniza a tabela da Copa 2026 manualmente.
//
// Uso:  npm run import:copa
//
// O servidor também sincroniza sozinho a cada COPA_SYNC_INTERVAL_MIN
// minutos (ver instrumentation.ts) — este CLI é para rodar sob demanda.

import { PrismaClient } from "@prisma/client";
import { syncCopa } from "./copa-sync.mjs";

const prisma = new PrismaClient();

const { created, updated, skipped } = await syncCopa(prisma);
console.log(
  `Importação concluída: ${created} criados, ${updated} atualizados, ${skipped} pulados (mata-mata a definir).`
);
await prisma.$disconnect();

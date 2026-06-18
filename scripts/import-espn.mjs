// Atualiza resultado/placar ao vivo pela ESPN manualmente.
//
// Uso:  npm run import:espn
//
// O servidor também roda isso sozinho a cada ESPN_SYNC_INTERVAL_MIN
// minutos (ver instrumentation.ts).

import { PrismaClient } from "@prisma/client";
import { syncEspn } from "./espn-sync.mjs";

const prisma = new PrismaClient();

const { live, finished, calls } = await syncEspn(prisma);
console.log(
  `ESPN: ${live} ao vivo, ${finished} encerrados atualizados (${calls} chamadas).`
);
await prisma.$disconnect();

import type { PrismaClient } from "@prisma/client";

export function syncCopa(prisma: PrismaClient): Promise<{
  created: number;
  updated: number;
  skipped: number;
}>;

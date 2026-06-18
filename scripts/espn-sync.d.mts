import type { PrismaClient } from "@prisma/client";

export function syncEspn(
  prisma: PrismaClient,
  now?: Date
): Promise<{ live: number; finished: number; calls: number }>;

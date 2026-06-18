"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Enquanto houver jogo ao vivo, atualiza os Server Components periodicamente
// (router.refresh re-renderiza no servidor sem perder estado do cliente).
export function LiveRefresher({ intervalMs = 30000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}

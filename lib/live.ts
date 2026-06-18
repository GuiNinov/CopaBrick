// Deriva o estado "ao vivo" de um jogo a partir dos campos gravados pela ESPN
// (scripts/espn-sync.mjs). Só vale enquanto liveStatus = "in" e a última
// atualização for recente — assim, se o sync parar, a tela não fica presa
// num "AO VIVO" eterno.

const LIVE_FRESH_MS = 15 * 60 * 1000;

export type LiveView = {
  homeScore: number;
  awayScore: number;
  clock: string;
};

export function liveView(
  m: {
    liveStatus: string | null;
    liveHomeScore: number | null;
    liveAwayScore: number | null;
    liveClock: string | null;
    liveUpdatedAt: Date | null;
  },
  now: Date = new Date()
): LiveView | null {
  if (m.liveStatus !== "in" || !m.liveUpdatedAt) return null;
  if (now.getTime() - m.liveUpdatedAt.getTime() > LIVE_FRESH_MS) return null;
  return {
    homeScore: m.liveHomeScore ?? 0,
    awayScore: m.liveAwayScore ?? 0,
    clock: m.liveClock ?? "ao vivo",
  };
}

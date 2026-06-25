// Apostas Especiais (opcionais): palpite de valor exato por time para várias
// métricas, mais um palpite de qual time terá mais posse. Acertar vale +7,
// errar -1. As estatísticas reais vêm da ESPN em Match.stats.

export const SPECIAL_POINTS_WIN = 7;
export const SPECIAL_POINTS_LOSS = -1;

export const POSSESSION = "possession";

// Métricas numéricas (palpite por time, valor exato). A chave é usada tanto
// como betType quanto como nome do campo em Match.stats.
export const SPECIAL_METRICS = [
  { key: "corners", label: "Escanteios" },
  { key: "shotsOnGoal", label: "Chutes ao gol" },
  { key: "yellowCards", label: "Cartões amarelos" },
  { key: "redCards", label: "Cartões vermelhos" },
  { key: "fouls", label: "Faltas" },
  { key: "offsides", label: "Impedimentos" },
  { key: "saves", label: "Defesas do goleiro" },
] as const;

export const NUMERIC_BET_TYPES = new Set<string>(
  SPECIAL_METRICS.map((m) => m.key)
);

export type MatchStats = {
  home: Record<string, number>;
  away: Record<string, number>;
};

export type SpecialBetLike = {
  betType: string;
  team: string;
  value: number | null;
};

// Interpreta o Json de Match.stats como MatchStats, ou null se ausente/inválido.
export function asMatchStats(stats: unknown): MatchStats | null {
  if (!stats || typeof stats !== "object") return null;
  const s = stats as { home?: unknown; away?: unknown };
  if (typeof s.home !== "object" || typeof s.away !== "object") return null;
  return s as MatchStats;
}

// Pontos de uma aposta especial dado o stats final do jogo.
// Retorna null enquanto o jogo não tem o dado (aposta ainda não resolvida).
export function specialBetPoints(
  bet: SpecialBetLike,
  stats: MatchStats | null
): number | null {
  if (!stats) return null;

  if (bet.betType === POSSESSION) {
    const home = stats.home.possession;
    const away = stats.away.possession;
    if (typeof home !== "number" || typeof away !== "number") return null;
    if (home === away) return SPECIAL_POINTS_LOSS;
    const winner = home > away ? "home" : "away";
    return bet.team === winner ? SPECIAL_POINTS_WIN : SPECIAL_POINTS_LOSS;
  }

  const side = bet.team === "home" ? stats.home : stats.away;
  const actual = side?.[bet.betType];
  if (typeof actual !== "number") return null;
  return actual === bet.value ? SPECIAL_POINTS_WIN : SPECIAL_POINTS_LOSS;
}

export const POINTS_EXACT = 3;
export const POINTS_OUTCOME = 1;

type Score = { homeScore: number; awayScore: number };

function outcome(s: Score): "home" | "away" | "draw" {
  if (s.homeScore > s.awayScore) return "home";
  if (s.homeScore < s.awayScore) return "away";
  return "draw";
}

/** Pontos de uma aposta dado o resultado real do jogo. */
export function betPoints(bet: Score, result: Score): number {
  if (
    bet.homeScore === result.homeScore &&
    bet.awayScore === result.awayScore
  ) {
    return POINTS_EXACT;
  }
  if (outcome(bet) === outcome(result)) return POINTS_OUTCOME;
  return 0;
}

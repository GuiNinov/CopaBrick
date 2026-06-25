import { prisma } from "./prisma";
import { betPoints, POINTS_EXACT } from "./scoring";
import { asMatchStats, specialBetPoints } from "./special-bets";

export type StandingRow = {
  id: string;
  name: string;
  points: number;
  specialPoints: number;
  exact: number;
  scoredBets: number;
};

/** Classificação geral, ordenada por pontos (desempate: placares exatos, nome). */
export async function getStandings(): Promise<StandingRow[]> {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      bets: {
        select: {
          homeScore: true,
          awayScore: true,
          match: { select: { homeScore: true, awayScore: true } },
        },
      },
      specialBets: {
        select: {
          betType: true,
          team: true,
          value: true,
          match: { select: { stats: true } },
        },
      },
    },
  });

  return users
    .map((u) => {
      let points = 0;
      let exact = 0;
      let scoredBets = 0;
      for (const bet of u.bets) {
        const { homeScore, awayScore } = bet.match;
        if (homeScore === null || awayScore === null) continue;
        const p = betPoints(bet, { homeScore, awayScore });
        points += p;
        scoredBets += 1;
        if (p === POINTS_EXACT) exact += 1;
      }
      let specialPoints = 0;
      for (const sb of u.specialBets) {
        const p = specialBetPoints(sb, asMatchStats(sb.match.stats));
        if (p !== null) specialPoints += p;
      }
      return {
        id: u.id,
        name: u.name,
        points: points + specialPoints,
        specialPoints,
        exact,
        scoredBets,
      };
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.exact - a.exact ||
        a.name.localeCompare(b.name)
    );
}

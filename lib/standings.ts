import { prisma } from "./prisma";
import { betPoints, POINTS_EXACT } from "./scoring";

export type StandingRow = {
  id: string;
  name: string;
  points: number;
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
      return { id: u.id, name: u.name, points, exact, scoredBets };
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.exact - a.exact ||
        a.name.localeCompare(b.name)
    );
}

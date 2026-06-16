// Classificação dos times em cada grupo, a partir dos resultados dos jogos.
// Não é o ranking de apostadores (lib/standings.ts) — é a tabela da Copa.
//
// Critérios de desempate (versão simplificada usada no bolão): pontos,
// saldo de gols, gols pró e, por fim, nome. A FIFA ainda usa confronto
// direto e fair play, que não reproduzimos aqui.

export type GroupStandingRow = {
  team: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
};

type MatchInput = {
  stage: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
};

export function computeGroupStandings(
  matches: MatchInput[]
): Record<string, GroupStandingRow[]> {
  const groups: Record<string, Map<string, GroupStandingRow>> = {};

  const ensure = (group: string, team: string) => {
    const table = (groups[group] ??= new Map());
    let row = table.get(team);
    if (!row) {
      row = {
        team,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDiff: 0,
        points: 0,
      };
      table.set(team, row);
    }
    return row;
  };

  for (const m of matches) {
    if (!m.stage.startsWith("Grupo")) continue;
    // Cadastra os times mesmo sem resultado, para aparecerem zerados na tabela
    const home = ensure(m.stage, m.homeTeam);
    const away = ensure(m.stage, m.awayTeam);
    if (m.homeScore === null || m.awayScore === null) continue;

    home.played++;
    away.played++;
    home.goalsFor += m.homeScore;
    home.goalsAgainst += m.awayScore;
    away.goalsFor += m.awayScore;
    away.goalsAgainst += m.homeScore;

    if (m.homeScore > m.awayScore) {
      home.wins++;
      home.points += 3;
      away.losses++;
    } else if (m.homeScore < m.awayScore) {
      away.wins++;
      away.points += 3;
      home.losses++;
    } else {
      home.draws++;
      away.draws++;
      home.points++;
      away.points++;
    }
  }

  const result: Record<string, GroupStandingRow[]> = {};
  for (const [group, table] of Object.entries(groups)) {
    for (const row of table.values()) {
      row.goalDiff = row.goalsFor - row.goalsAgainst;
    }
    result[group] = [...table.values()].sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDiff - a.goalDiff ||
        b.goalsFor - a.goalsFor ||
        a.team.localeCompare(b.team)
    );
  }
  return result;
}

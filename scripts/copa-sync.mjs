// Sincroniza a tabela da Copa 2026 (fixturedownload.com) com o banco do bolão.
// Usado pelo CLI (scripts/import-copa2026.mjs) e pelo sync automático
// do servidor (instrumentation.ts).
//
// Jogos são identificados pelo número oficial da FIFA, então rodar de novo
// nunca duplica: atualiza datas/resultados e cadastra os jogos do mata-mata
// quando os classificados forem definidos (placeholders "2A", "W73" etc.
// são pulados). Resultado lançado manualmente pelo admin não é sobrescrito.

const FEED_URL = "https://fixturedownload.com/feed/json/fifa-world-cup-2026";

export const TEAM_PT = {
  Algeria: "Argélia",
  Argentina: "Argentina",
  Australia: "Austrália",
  Austria: "Áustria",
  Belgium: "Bélgica",
  "Bosnia and Herzegovina": "Bósnia e Herzegovina",
  Brazil: "Brasil",
  "Cabo Verde": "Cabo Verde",
  Canada: "Canadá",
  Colombia: "Colômbia",
  "Congo DR": "RD Congo",
  Croatia: "Croácia",
  "Curaçao": "Curaçao",
  Czechia: "Tchéquia",
  "Côte d'Ivoire": "Costa do Marfim",
  Ecuador: "Equador",
  Egypt: "Egito",
  England: "Inglaterra",
  France: "França",
  Germany: "Alemanha",
  Ghana: "Gana",
  Haiti: "Haiti",
  "IR Iran": "Irã",
  Iraq: "Iraque",
  Japan: "Japão",
  Jordan: "Jordânia",
  "Korea Republic": "Coreia do Sul",
  Mexico: "México",
  Morocco: "Marrocos",
  Netherlands: "Holanda",
  "New Zealand": "Nova Zelândia",
  Norway: "Noruega",
  Panama: "Panamá",
  Paraguay: "Paraguai",
  Portugal: "Portugal",
  Qatar: "Catar",
  "Saudi Arabia": "Arábia Saudita",
  Scotland: "Escócia",
  Senegal: "Senegal",
  "South Africa": "África do Sul",
  Spain: "Espanha",
  Sweden: "Suécia",
  Switzerland: "Suíça",
  Tunisia: "Tunísia",
  "Türkiye": "Turquia",
  USA: "Estados Unidos",
  Uruguay: "Uruguai",
  Uzbekistan: "Uzbequistão",
};

function stageLabel(match) {
  if (match.Group) return match.Group.replace("Group", "Grupo");
  switch (match.RoundNumber) {
    case 4:
      return "16 avos de final";
    case 5:
      return "Oitavas de final";
    case 6:
      return "Quartas de final";
    case 7:
      return "Semifinal";
    case 8:
      return match.MatchNumber === 104 ? "Final" : "3º lugar";
    default:
      return "Mata-mata";
  }
}

export async function syncCopa(prisma) {
  const res = await fetch(FEED_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (BolaoBrick)" },
  });
  if (!res.ok) {
    throw new Error(`Falha ao baixar a tabela: HTTP ${res.status}`);
  }
  const fixtures = await res.json();

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const f of fixtures) {
    const homeTeam = TEAM_PT[f.HomeTeam];
    const awayTeam = TEAM_PT[f.AwayTeam];

    // Mata-mata ainda sem os classificados definidos
    if (!homeTeam || !awayTeam) {
      skipped++;
      continue;
    }

    const data = {
      homeTeam,
      awayTeam,
      stage: stageLabel(f),
      round: f.RoundNumber,
      kickoff: new Date(f.DateUtc),
      homeScore: f.HomeTeamScore,
      awayScore: f.AwayTeamScore,
    };

    const existing = await prisma.match.findUnique({
      where: { fifaMatchNumber: f.MatchNumber },
    });

    if (existing) {
      // Não sobrescreve resultado lançado manualmente pelo admin
      if (existing.homeScore !== null && data.homeScore === null) {
        data.homeScore = existing.homeScore;
        data.awayScore = existing.awayScore;
      }
      await prisma.match.update({ where: { id: existing.id }, data });
      updated++;
    } else {
      await prisma.match.create({
        data: { ...data, fifaMatchNumber: f.MatchNumber },
      });
      created++;
    }
  }

  return { created, updated, skipped };
}

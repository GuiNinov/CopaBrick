// Resultados rápidos e placar ao vivo via API pública da ESPN.
// O feed do fixturedownload (copa-sync.mjs) demora horas para publicar o
// placar; a ESPN é praticamente em tempo real e gratuita, sem chave.
//
// Mantém o copa-sync como fonte da tabela/calendário; a ESPN só atualiza
// resultado e estado ao vivo dos jogos em andamento ou recém-encerrados.
//
// - Jogo ao vivo: grava liveStatus="in", liveHomeScore/away, liveClock.
// - Jogo encerrado: grava o placar final em homeScore/awayScore (sem
//   sobrescrever resultado lançado na mão) e zera o estado ao vivo.
//
// Identifica os jogos por horário de início + nomes dos times (a ESPN usa
// inglês; mapeamos para o português do banco).

import { TEAM_PT } from "./copa-sync.mjs";

const SCOREBOARD =
  "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard";

// Janela de jogos a observar: do início até ~4h depois (cobre prorrogação
// e pênaltis). Fora disso não há nada ao vivo, e nem chamamos a ESPN.
const ACTIVE_BEFORE_MS = 4 * 60 * 60 * 1000;
const ACTIVE_AFTER_MS = 15 * 60 * 1000; // começa a observar 15min antes

// Nomes que a ESPN escreve diferente do nosso feed (inglês → português).
const ESPN_ALIASES = {
  "Bosnia-Herzegovina": "Bósnia e Herzegovina",
  "Cape Verde": "Cabo Verde",
  Iran: "Irã",
  "Ivory Coast": "Costa do Marfim",
  "South Korea": "Coreia do Sul",
  "United States": "Estados Unidos",
};

function normalize(name) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// normalizado (qualquer grafia em inglês) → nome em português do banco
const NAME_TO_PT = new Map();
for (const [en, pt] of Object.entries(TEAM_PT)) {
  NAME_TO_PT.set(normalize(en), pt);
}
for (const [en, pt] of Object.entries(ESPN_ALIASES)) {
  NAME_TO_PT.set(normalize(en), pt);
}

function ptName(espnName) {
  return NAME_TO_PT.get(normalize(espnName)) ?? null;
}

function utcDateStamp(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

async function fetchScoreboard(stamp) {
  const res = await fetch(`${SCOREBOARD}?dates=${stamp}`, {
    headers: { "User-Agent": "Mozilla/5.0 (BolaoBrick)" },
  });
  if (!res.ok) throw new Error(`ESPN HTTP ${res.status} (dates=${stamp})`);
  const body = await res.json();
  return body.events ?? [];
}

export async function syncEspn(prisma, now = new Date()) {
  // Jogos que podem estar ao vivo agora ou ter acabado de encerrar
  const candidates = await prisma.match.findMany({
    where: {
      kickoff: {
        gte: new Date(now.getTime() - ACTIVE_BEFORE_MS),
        lte: new Date(now.getTime() + ACTIVE_AFTER_MS),
      },
    },
    select: {
      id: true,
      homeTeam: true,
      awayTeam: true,
      kickoff: true,
      homeScore: true,
    },
  });
  if (candidates.length === 0) return { live: 0, finished: 0, calls: 0 };

  // Datas da ESPN a buscar (UTC ±1 dia para cobrir diferença de fuso)
  const stamps = new Set();
  for (const m of candidates) {
    const t = m.kickoff.getTime();
    stamps.add(utcDateStamp(t - 24 * 60 * 60 * 1000));
    stamps.add(utcDateStamp(t));
    stamps.add(utcDateStamp(t + 24 * 60 * 60 * 1000));
  }

  // Índice dos eventos da ESPN por horário + par de times (em português)
  const index = new Map();
  let calls = 0;
  for (const stamp of stamps) {
    let events;
    try {
      events = await fetchScoreboard(stamp);
      calls++;
    } catch (err) {
      console.warn(`[espn-sync] ${err.message}`);
      continue;
    }
    for (const e of events) {
      const comp = e.competitions?.[0];
      if (!comp) continue;
      const home = comp.competitors?.find((c) => c.homeAway === "home");
      const away = comp.competitors?.find((c) => c.homeAway === "away");
      if (!home || !away) continue;
      const ptHome = ptName(home.team?.displayName ?? "");
      const ptAway = ptName(away.team?.displayName ?? "");
      if (!ptHome || !ptAway) continue;
      const key = `${new Date(e.date).getTime()}|${ptHome}|${ptAway}`;
      index.set(key, { comp, home, away });
    }
  }

  let live = 0;
  let finished = 0;
  for (const m of candidates) {
    const key = `${m.kickoff.getTime()}|${m.homeTeam}|${m.awayTeam}`;
    const hit = index.get(key);
    if (!hit) continue;

    const status = hit.comp.status?.type ?? {};
    const state = status.state; // "pre" | "in" | "post"
    const hs = Number(hit.home.score);
    const as = Number(hit.away.score);

    if (state === "post" || status.completed) {
      const data = {
        liveStatus: null,
        liveHomeScore: null,
        liveAwayScore: null,
        liveClock: null,
        liveUpdatedAt: now,
      };
      // Não sobrescreve resultado já preenchido (ex: lançado na mão)
      if (m.homeScore === null && Number.isFinite(hs) && Number.isFinite(as)) {
        data.homeScore = hs;
        data.awayScore = as;
        finished++;
      }
      await prisma.match.update({ where: { id: m.id }, data });
    } else if (state === "in") {
      await prisma.match.update({
        where: { id: m.id },
        data: {
          liveStatus: "in",
          liveHomeScore: Number.isFinite(hs) ? hs : null,
          liveAwayScore: Number.isFinite(as) ? as : null,
          liveClock: hit.comp.status?.displayClock ?? status.shortDetail ?? null,
          liveUpdatedAt: now,
        },
      });
      live++;
    }
  }

  return { live, finished, calls };
}

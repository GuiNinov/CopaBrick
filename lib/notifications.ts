// Notificações do bolão no Slack, disparadas pelo loop do instrumentation.ts:
// - aviso quando as apostas de um jogo estão perto de fechar (próximas 2h)
// - digest diário (enviado a partir das 9h de Brasília) com os jogos de agora
//   até as 9h do dia seguinte, contemplando também os da madrugada

import { prisma } from "./prisma";
import { sendSlack } from "./slack";
import { bettingClosesAt } from "./rules";
import { teamFlag } from "./flags";

const WARN_WINDOW_MS = 2 * 60 * 60 * 1000;
const DIGEST_HOUR_SP = 9;

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
});

function appUrl(path = ""): string {
  const base = process.env.APP_URL ?? "";
  return base ? `${base}${path}` : "";
}

function matchLine(m: {
  id: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: Date;
}): string {
  const game = `${teamFlag(m.homeTeam)} ${m.homeTeam} × ${m.awayTeam} ${teamFlag(m.awayTeam)}`;
  const url = appUrl(`/jogos/${m.id}`);
  return url
    ? `• <${url}|${game}> — ${timeFormatter.format(m.kickoff)}`
    : `• ${game} — ${timeFormatter.format(m.kickoff)}`;
}

/** Avisa uma única vez por jogo quando as apostas fecham nas próximas 2h. */
export async function notifyClosingBets(now = new Date()) {
  const candidates = await prisma.match.findMany({
    where: { deadlineNotifiedAt: null, kickoff: { gt: now } },
    orderBy: { kickoff: "asc" },
  });

  const closing = candidates.filter((m) => {
    const closes = bettingClosesAt(m.kickoff);
    return closes > now && closes.getTime() - now.getTime() <= WARN_WINDOW_MS;
  });
  if (closing.length === 0) return;

  const lines = closing.map(
    (m) =>
      `${matchLine(m)} (apostas até ${timeFormatter.format(bettingClosesAt(m.kickoff))})`
  );
  const ok = await sendSlack(
    `⏰ *Apostas fechando!* Corre que ainda dá tempo:\n${lines.join("\n")}`
  );

  if (ok) {
    await prisma.match.updateMany({
      where: { id: { in: closing.map((m) => m.id) } },
      data: { deadlineNotifiedAt: now },
    });
  }
}

/**
 * Digest diário, enviado uma vez a partir das 9h de Brasília: lista os jogos
 * de agora até as 9h do dia seguinte, incluindo os da madrugada (que caem no
 * dia seguinte no calendário). O início em "agora" evita repetir, no digest do
 * dia seguinte, os jogos de madrugada que já terminaram.
 */
export async function sendDailyDigest(now = new Date()) {
  const hourSP = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "America/Sao_Paulo",
    }).format(now)
  );
  if (hourSP < DIGEST_HOUR_SP) return;

  const today = isoDateFormatter.format(now);
  const state = await prisma.appState.findUnique({
    where: { key: "lastDigestDate" },
  });
  if (state?.value === today) return;

  // Janela: de agora até as 9h de Brasília do dia seguinte. O Brasil não tem
  // horário de verão, então o offset -03:00 é fixo e a soma em ms é segura.
  const dayStart = new Date(`${today}T00:00:00-03:00`);
  const windowEnd = new Date(
    dayStart.getTime() + (24 + DIGEST_HOUR_SP) * 60 * 60 * 1000
  );
  const matches = await prisma.match.findMany({
    where: { kickoff: { gte: now, lt: windowEnd } },
    orderBy: { kickoff: "asc" },
  });

  let sent = true;
  if (matches.length > 0) {
    const lines = matches.map(matchLine);
    const url = appUrl("/jogos");
    sent = await sendSlack(
      `🏆 *Jogos de hoje na Copa!* Já registrou seus palpites?\n${lines.join("\n")}` +
        (url ? `\n\n👉 <${url}|Apostar no Bolão Brick>` : "")
    );
  }

  if (sent) {
    await prisma.appState.upsert({
      where: { key: "lastDigestDate" },
      create: { key: "lastDigestDate", value: today },
      update: { value: today },
    });
  }
}

export async function runSlackNotifications() {
  if (!process.env.SLACK_WEBHOOK_URL) return;
  await sendDailyDigest();
  await notifyClosingBets();
}

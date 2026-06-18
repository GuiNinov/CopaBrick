import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { type MatchView } from "@/components/MatchCard";
import { MatchList } from "@/components/MatchList";
import { LiveRefresher } from "@/components/LiveRefresher";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { betPoints } from "@/lib/scoring";
import { bettingClosesAt, isBettingOpen } from "@/lib/rules";
import { getStandings } from "@/lib/standings";
import { computeGroupStandings } from "@/lib/group-standings";
import { liveView } from "@/lib/live";
import { teamFlag } from "@/lib/flags";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

// en-CA produz YYYY-MM-DD, mesmo formato do <input type="date">
const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
});

// Cabeçalho de cada dia na view Linha do tempo (ex: "quinta-feira, 11 de junho")
const dayFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  timeZone: "America/Sao_Paulo",
});

function ordinal(position: number): string {
  return `${position}º`;
}

export default async function JogosPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [matches, standings] = await Promise.all([
    prisma.match.findMany({
      orderBy: { kickoff: "asc" },
      include: { bets: { where: { userId: user.id } } },
    }),
    getStandings(),
  ]);

  const groupStandings = computeGroupStandings(matches);

  const now = new Date();
  const views: MatchView[] = matches.map((m) => {
    const myBet = m.bets[0] ?? null;
    const hasResult = m.homeScore !== null && m.awayScore !== null;
    return {
      id: m.id,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      stage: m.stage,
      round: m.round,
      kickoffLabel: dateFormatter.format(m.kickoff),
      kickoffDate: isoDateFormatter.format(m.kickoff),
      dayLabel: dayFormatter.format(m.kickoff),
      deadlineLabel: timeFormatter.format(bettingClosesAt(m.kickoff)),
      isOpen: isBettingOpen(m.kickoff, now),
      homeScore: m.homeScore,
      awayScore: m.awayScore,
      live: liveView(m, now),
      myBet: myBet
        ? { homeScore: myBet.homeScore, awayScore: myBet.awayScore }
        : null,
      myPoints:
        myBet && hasResult
          ? betPoints(myBet, {
              homeScore: m.homeScore!,
              awayScore: m.awayScore!,
            })
          : null,
    };
  });

  const liveMatches = views.filter((v) => v.live);
  const liveMatch = liveMatches[0];
  const anyLive = liveMatches.length > 0;

  const myRow = standings.find((r) => r.id === user.id);
  const myPosition = standings.findIndex((r) => r.id === user.id) + 1;
  const pending = views.filter((v) => v.isOpen && !v.myBet).length;
  const nextMatch = views.find((v) => v.isOpen);

  const firstName = user.name.split(" ")[0];

  const stats = [
    { label: "Seus pontos", value: String(myRow?.points ?? 0) },
    {
      label: "Sua posição",
      value: myPosition > 0 ? ordinal(myPosition) : "–",
      hint: `de ${standings.length} participante${standings.length === 1 ? "" : "s"}`,
    },
  ];

  return (
    <>
      {anyLive && <LiveRefresher />}
      <Navbar userName={user.name} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Olá, {firstName}! 👋</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Placar exato vale 3 pontos, acertar o resultado vale 1 ponto. Apostas
          fecham 1 hora antes de cada jogo.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label} className="py-4">
              <CardContent className="px-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {s.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  {s.value}
                </p>
                {s.hint && (
                  <p className="text-xs text-muted-foreground">{s.hint}</p>
                )}
              </CardContent>
            </Card>
          ))}

          {liveMatch ? (
            <Link href={`/jogos/${liveMatch.id}`} className="block">
              <Card className="h-full border-red-200 bg-red-50/40 py-4 transition hover:border-red-300">
                <CardContent className="px-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-red-600">
                    <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-600" />
                    Ao vivo {liveMatch.live!.clock}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-red-600">
                    {liveMatch.live!.homeScore} × {liveMatch.live!.awayScore}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {teamFlag(liveMatch.homeTeam)} {liveMatch.homeTeam} ×{" "}
                    {liveMatch.awayTeam} {teamFlag(liveMatch.awayTeam)}
                    {liveMatches.length > 1 &&
                      ` · +${liveMatches.length - 1} ao vivo`}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ) : (
            <Card className="py-4">
              <CardContent className="px-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Apostas pendentes
                </p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  {pending}
                </p>
                <p className="text-xs text-muted-foreground">
                  {pending > 0 ? "não fique de fora!" : "tudo em dia ✓"}
                </p>
              </CardContent>
            </Card>
          )}

          <Card className="py-4">
            <CardContent className="px-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Próximo jogo
              </p>
              {nextMatch ? (
                <>
                  <p className="mt-1 truncate text-sm font-bold">
                    {teamFlag(nextMatch.homeTeam)} {nextMatch.homeTeam} ×{" "}
                    {nextMatch.awayTeam} {teamFlag(nextMatch.awayTeam)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {nextMatch.kickoffLabel}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">
                  Nenhum jogo aberto
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {views.length === 0 ? (
          <p className="mt-8 rounded-xl border border-dashed p-8 text-center text-muted-foreground">
            Nenhum jogo cadastrado ainda.
          </p>
        ) : (
          <MatchList matches={views} groupStandings={groupStandings} />
        )}
      </main>
    </>
  );
}

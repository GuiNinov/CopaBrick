import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { BetForm } from "@/components/BetForm";
import { LiveRefresher } from "@/components/LiveRefresher";
import { SpecialBets } from "@/components/SpecialBets";
import { pointsBadge } from "@/components/PointsBadge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { betPoints } from "@/lib/scoring";
import { bettingClosesAt, isBettingOpen } from "@/lib/rules";
import { liveView } from "@/lib/live";
import { asMatchStats } from "@/lib/special-bets";
import { teamFlag } from "@/lib/flags";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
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

export default async function JogoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const match = await prisma.match.findUnique({ where: { id } });
  if (!match) notFound();

  const open = isBettingOpen(match.kickoff);
  const live = liveView(match);
  const hasResult = match.homeScore !== null && match.awayScore !== null;
  const result = hasResult
    ? { homeScore: match.homeScore!, awayScore: match.awayScore! }
    : null;

  const myBet = await prisma.bet.findUnique({
    where: { userId_matchId: { userId: user.id, matchId: match.id } },
    select: { homeScore: true, awayScore: true },
  });

  const mySpecialBets = await prisma.specialBet.findMany({
    where: { matchId: match.id, userId: user.id },
    select: { betType: true, team: true, value: true },
  });
  const matchStats = asMatchStats(match.stats);

  // Palpites dos outros só são expostos depois que as apostas fecham
  const allBets = open
    ? []
    : await prisma.bet.findMany({
        where: { matchId: match.id },
        select: {
          homeScore: true,
          awayScore: true,
          user: { select: { id: true, name: true } },
        },
      });

  const rows = allBets
    .map((b) => ({
      userId: b.user.id,
      name: b.user.name,
      homeScore: b.homeScore,
      awayScore: b.awayScore,
      points: result ? betPoints(b, result) : null,
    }))
    .sort(
      (a, b) =>
        (b.points ?? 0) - (a.points ?? 0) || a.name.localeCompare(b.name)
    );

  const exactCount = rows.filter((r) => r.points === 3).length;
  const outcomeCount = rows.filter((r) => r.points === 1).length;

  return (
    <>
      {live && <LiveRefresher />}
      <Navbar userName={user.name} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Link
          href="/jogos"
          className="text-sm text-muted-foreground hover:text-primary"
        >
          ← Todos os jogos
        </Link>

        <Card className="mt-4">
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary-light/60 text-primary-dark"
              >
                {match.stage}
                {match.round !== null &&
                  match.round <= 3 &&
                  ` · Rodada ${match.round}`}
              </Badge>
              {live ? (
                <span className="flex items-center gap-1.5 font-semibold text-red-600">
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-600" />
                  AO VIVO {live.clock}
                </span>
              ) : (
                <span>{dateFormatter.format(match.kickoff)}</span>
              )}
            </div>

            <div className="flex items-center justify-center gap-4">
              <div className="flex flex-1 flex-col items-end gap-1">
                <span className="text-3xl">{teamFlag(match.homeTeam)}</span>
                <span className="text-center font-bold sm:text-lg">
                  {match.homeTeam}
                </span>
              </div>
              <div className="px-2 text-center">
                {hasResult ? (
                  <span className="rounded-xl bg-muted px-4 py-2 text-3xl font-bold">
                    {match.homeScore} × {match.awayScore}
                  </span>
                ) : live ? (
                  <span className="rounded-xl bg-red-50 px-4 py-2 text-3xl font-bold text-red-600 ring-1 ring-red-200">
                    {live.homeScore} × {live.awayScore}
                  </span>
                ) : (
                  <span className="text-2xl font-bold text-muted-foreground/50">
                    vs
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col items-start gap-1">
                <span className="text-3xl">{teamFlag(match.awayTeam)}</span>
                <span className="text-center font-bold sm:text-lg">
                  {match.awayTeam}
                </span>
              </div>
            </div>

            {!hasResult && (
              <p className="text-center text-xs text-muted-foreground">
                {live
                  ? "Jogo em andamento"
                  : open
                    ? `Apostas abertas até ${timeFormatter.format(bettingClosesAt(match.kickoff))}`
                    : "Apostas fechadas — aguardando o jogo"}
              </p>
            )}
          </CardContent>
        </Card>

        {open && (
          <Card className="mt-4">
            <CardContent>
              <h2 className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {myBet ? "Sua aposta" : "Faça sua aposta"}
              </h2>
              <BetForm
                matchId={match.id}
                homeTeam={match.homeTeam}
                awayTeam={match.awayTeam}
                deadlineLabel={timeFormatter.format(
                  bettingClosesAt(match.kickoff)
                )}
                myBet={myBet}
              />
            </CardContent>
          </Card>
        )}

        <Card className="mt-4">
          <CardContent>
            <h2 className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              ⭐ Apostas Especiais
            </h2>
            <SpecialBets
              matchId={match.id}
              homeTeam={match.homeTeam}
              awayTeam={match.awayTeam}
              isOpen={open}
              myBets={mySpecialBets}
              stats={matchStats}
            />
          </CardContent>
        </Card>

        {!open && (
          <Card className="mt-4 py-0">
            <CardContent className="px-0">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Palpites ({rows.length})
                </h2>
                {hasResult && rows.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {exactCount} cravou{exactCount === 1 ? "" : "ram"} ·{" "}
                    {outcomeCount} acertou{outcomeCount === 1 ? "" : "aram"} o
                    resultado
                  </p>
                )}
              </div>
              {rows.length === 0 ? (
                <p className="px-4 pb-6 text-center text-sm text-muted-foreground">
                  Ninguém apostou neste jogo.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-4">Participante</TableHead>
                      <TableHead className="text-center">Palpite</TableHead>
                      {hasResult && (
                        <TableHead className="pr-4 text-right">
                          Pontos
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow
                        key={r.userId}
                        className={
                          r.userId === user.id ? "bg-primary-light/40" : ""
                        }
                      >
                        <TableCell className="pl-4 font-medium">
                          {r.name}
                          {r.userId === user.id && (
                            <Badge
                              variant="outline"
                              className="ml-2 border-primary/30 text-primary-dark"
                            >
                              você
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-center font-semibold">
                          {r.homeScore} × {r.awayScore}
                        </TableCell>
                        {hasResult && (
                          <TableCell className="pr-4 text-right">
                            {pointsBadge(r.points!)}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </>
  );
}

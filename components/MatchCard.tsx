import Link from "next/link";
import { teamFlag } from "@/lib/flags";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type MatchView = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  stage: string;
  round: number | null;
  kickoffLabel: string;
  deadlineLabel: string;
  isOpen: boolean;
  homeScore: number | null;
  awayScore: number | null;
  myBet: { homeScore: number; awayScore: number } | null;
  myPoints: number | null;
};

export function pointsBadge(points: number) {
  if (points === 3)
    return <Badge className="bg-green-600">Placar exato · 3 pts</Badge>;
  if (points === 1)
    return <Badge className="bg-amber-500">Resultado certo · 1 pt</Badge>;
  return <Badge variant="secondary">0 pts</Badge>;
}

function statusLine(match: MatchView) {
  const hasResult = match.homeScore !== null;

  if (match.isOpen) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Apostas até {match.deadlineLabel}
        </span>
        {match.myBet ? (
          <span className="text-xs font-medium text-green-700">
            Seu palpite: {match.myBet.homeScore} × {match.myBet.awayScore}
          </span>
        ) : (
          <Badge
            variant="outline"
            className="border-primary/40 text-primary-dark"
          >
            Aposte agora
          </Badge>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">
        {hasResult ? "Encerrado" : "Apostas fechadas"}
      </span>
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {match.myBet
          ? `Seu palpite: ${match.myBet.homeScore} × ${match.myBet.awayScore}`
          : "Você não apostou"}
        {match.myPoints !== null && pointsBadge(match.myPoints)}
      </span>
    </div>
  );
}

export function MatchCard({ match }: { match: MatchView }) {
  return (
    <Link href={`/jogos/${match.id}`} className="group block">
      <Card className="py-4 transition group-hover:border-primary/50 group-hover:shadow-md">
        <CardContent className="space-y-3 px-4">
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
            <span>{match.kickoffLabel}</span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="flex-1 text-right text-sm font-semibold">
              {match.homeTeam} {teamFlag(match.homeTeam)}
            </span>
            <span
              className={`rounded-lg px-3 py-1.5 text-lg font-bold ${
                match.homeScore !== null
                  ? "bg-muted"
                  : "text-muted-foreground/60"
              }`}
            >
              {match.homeScore !== null
                ? `${match.homeScore} × ${match.awayScore}`
                : "vs"}
            </span>
            <span className="flex-1 text-left text-sm font-semibold">
              {teamFlag(match.awayTeam)} {match.awayTeam}
            </span>
          </div>

          {statusLine(match)}
        </CardContent>
      </Card>
    </Link>
  );
}

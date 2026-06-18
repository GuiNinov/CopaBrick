"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveBet, type ActionState } from "@/lib/actions";
import { teamFlag } from "@/lib/flags";
import type { LiveView } from "@/lib/live";
import { pointsBadge } from "./PointsBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export type MatchView = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  stage: string;
  round: number | null;
  kickoffLabel: string;
  kickoffDate: string; // YYYY-MM-DD no fuso de São Paulo, para o filtro de data
  dayLabel: string; // cabeçalho do dia na view Linha do tempo
  deadlineLabel: string;
  isOpen: boolean;
  homeScore: number | null;
  awayScore: number | null;
  live: LiveView | null;
  myBet: { homeScore: number; awayScore: number } | null;
  myPoints: number | null;
};

function LiveBadge({ clock }: { clock: string }) {
  return (
    <span className="flex items-center gap-1.5 font-semibold text-red-600">
      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-600" />
      AO VIVO {clock}
    </span>
  );
}

function InlineBetForm({ match }: { match: MatchView }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveBet,
    undefined
  );

  return (
    <form
      action={formAction}
      className="flex items-center gap-2 border-t pt-3"
    >
      <input type="hidden" name="matchId" value={match.id} />
      <Input
        name="homeScore"
        type="number"
        min={0}
        max={99}
        required
        defaultValue={match.myBet?.homeScore ?? ""}
        aria-label={`Gols ${match.homeTeam}`}
        className="h-8 w-12 px-1 text-center font-bold"
      />
      <span className="text-xs text-muted-foreground">×</span>
      <Input
        name="awayScore"
        type="number"
        min={0}
        max={99}
        required
        defaultValue={match.myBet?.awayScore ?? ""}
        aria-label={`Gols ${match.awayTeam}`}
        className="h-8 w-12 px-1 text-center font-bold"
      />
      <Button type="submit" size="sm" variant="outline" disabled={pending} className="h-8">
        {pending ? "..." : match.myBet ? "Atualizar" : "Apostar"}
      </Button>
      {state?.error ? (
        <span className="text-xs text-destructive">{state.error}</span>
      ) : (
        match.myBet &&
        !pending && <span className="text-xs text-green-700">✓</span>
      )}
      <Link
        href={`/jogos/${match.id}`}
        className="ml-auto text-xs text-muted-foreground hover:text-primary"
      >
        Ver jogo →
      </Link>
    </form>
  );
}

function statusLine(match: MatchView) {
  const hasResult = match.homeScore !== null;

  if (match.live) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-red-600">Em andamento</span>
        {match.myBet && (
          <span className="text-xs text-muted-foreground">
            Seu palpite: {match.myBet.homeScore} × {match.myBet.awayScore}
          </span>
        )}
      </div>
    );
  }

  if (match.isOpen) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Apostas até {match.deadlineLabel}
        </span>
        {!match.myBet && (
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
    <Card className="py-4 transition hover:border-primary/50 hover:shadow-md">
      <CardContent className="space-y-3 px-4">
        <Link href={`/jogos/${match.id}`} className="block space-y-3">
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
            {match.live ? (
              <LiveBadge clock={match.live.clock} />
            ) : (
              <span>{match.kickoffLabel}</span>
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="flex-1 text-right text-sm font-semibold">
              {match.homeTeam} {teamFlag(match.homeTeam)}
            </span>
            {match.homeScore !== null ? (
              <span className="rounded-lg bg-muted px-3 py-1.5 text-lg font-bold">
                {match.homeScore} × {match.awayScore}
              </span>
            ) : match.live ? (
              <span className="rounded-lg bg-red-50 px-3 py-1.5 text-lg font-bold text-red-600 ring-1 ring-red-200">
                {match.live.homeScore} × {match.live.awayScore}
              </span>
            ) : (
              <span className="rounded-lg px-3 py-1.5 text-lg font-bold text-muted-foreground/60">
                vs
              </span>
            )}
            <span className="flex-1 text-left text-sm font-semibold">
              {teamFlag(match.awayTeam)} {match.awayTeam}
            </span>
          </div>

          {statusLine(match)}
        </Link>

        {match.isOpen && <InlineBetForm match={match} />}
      </CardContent>
    </Card>
  );
}

"use client";

import { useActionState } from "react";
import { saveBet, type ActionState } from "@/lib/actions";
import { teamFlag } from "@/lib/flags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type BetFormProps = {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  deadlineLabel: string;
  myBet: { homeScore: number; awayScore: number } | null;
};

export function BetForm({
  matchId,
  homeTeam,
  awayTeam,
  deadlineLabel,
  myBet,
}: BetFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveBet,
    undefined
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="matchId" value={matchId} />

      <div className="flex items-center justify-center gap-4">
        <span className="flex-1 text-right font-semibold">
          {homeTeam} {teamFlag(homeTeam)}
        </span>
        <Input
          name="homeScore"
          type="number"
          min={0}
          max={99}
          required
          defaultValue={myBet?.homeScore ?? ""}
          className="h-14 w-16 text-center !text-2xl font-bold"
        />
        <span className="text-xl text-muted-foreground">×</span>
        <Input
          name="awayScore"
          type="number"
          min={0}
          max={99}
          required
          defaultValue={myBet?.awayScore ?? ""}
          className="h-14 w-16 text-center !text-2xl font-bold"
        />
        <span className="flex-1 font-semibold">
          {teamFlag(awayTeam)} {awayTeam}
        </span>
      </div>

      {state?.error && (
        <p className="text-center text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex flex-col items-center gap-2">
        <Button type="submit" disabled={pending} className="px-8">
          {pending
            ? "Salvando..."
            : myBet
              ? "Atualizar aposta"
              : "Confirmar aposta"}
        </Button>
        {myBet && !pending && (
          <span className="text-xs text-green-700">✓ Aposta salva</span>
        )}
        <p className="text-xs text-muted-foreground">
          Você pode editar até {deadlineLabel}. Depois disso os palpites de
          todos ficam visíveis.
        </p>
      </div>
    </form>
  );
}

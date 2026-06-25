"use client";

import { Fragment, useActionState } from "react";
import { saveSpecialBets, type ActionState } from "@/lib/actions";
import {
  SPECIAL_METRICS,
  POSSESSION,
  specialBetPoints,
  type MatchStats,
} from "@/lib/special-bets";
import { teamFlag } from "@/lib/flags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type SpecialBetView = {
  betType: string;
  team: string;
  value: number | null;
};

const METRIC_LABEL = new Map<string, string>(
  SPECIAL_METRICS.map((m) => [m.key, m.label])
);

function pointsBadge(points: number) {
  const win = points > 0;
  return (
    <span
      className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
        win ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
      }`}
    >
      {win ? "+7" : "-1"}
    </span>
  );
}

export function SpecialBets({
  matchId,
  homeTeam,
  awayTeam,
  isOpen,
  myBets,
  stats,
}: {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  isOpen: boolean;
  myBets: SpecialBetView[];
  stats: MatchStats | null;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    saveSpecialBets,
    undefined
  );

  const byKey = new Map(myBets.map((b) => [`${b.betType}_${b.team}`, b]));
  const possessionPick =
    myBets.find((b) => b.betType === POSSESSION)?.team ?? "";

  // ---- Encerrado: mostra os palpites do usuário e o resultado ----
  if (!isOpen) {
    if (myBets.length === 0) {
      return (
        <p className="text-center text-sm text-muted-foreground">
          Você não fez apostas especiais neste jogo.
        </p>
      );
    }

    const numericBets = myBets.filter((b) => b.betType !== POSSESSION);
    const possBet = myBets.find((b) => b.betType === POSSESSION);
    const total = myBets.reduce(
      (sum, b) => sum + (specialBetPoints(b, stats) ?? 0),
      0
    );

    const teamName = (t: string) => (t === "home" ? homeTeam : awayTeam);

    return (
      <div className="space-y-2 text-sm">
        {numericBets.map((b) => {
          const actual = stats?.[b.team === "home" ? "home" : "away"]?.[
            b.betType
          ];
          const pts = specialBetPoints(b, stats);
          return (
            <div
              key={`${b.betType}_${b.team}`}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-muted-foreground">
                {METRIC_LABEL.get(b.betType)} · {teamFlag(teamName(b.team))}{" "}
                {teamName(b.team)}
              </span>
              <span className="flex items-center gap-2">
                <span className="font-semibold">
                  {b.value}
                  {typeof actual === "number" && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (real {actual})
                    </span>
                  )}
                </span>
                {pts !== null && pointsBadge(pts)}
              </span>
            </div>
          );
        })}

        {possBet && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Mais posse de bola</span>
            <span className="flex items-center gap-2">
              <span className="font-semibold">
                {teamFlag(teamName(possBet.team))} {teamName(possBet.team)}
              </span>
              {specialBetPoints(possBet, stats) !== null &&
                pointsBadge(specialBetPoints(possBet, stats)!)}
            </span>
          </div>
        )}

        {stats ? (
          <p className="border-t pt-2 text-right font-semibold">
            Total especiais: {total > 0 ? `+${total}` : total}
          </p>
        ) : (
          <p className="border-t pt-2 text-center text-xs text-muted-foreground">
            Aguardando as estatísticas do jogo para pontuar.
          </p>
        )}
      </div>
    );
  }

  // ---- Aberto: formulário editável ----
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="matchId" value={matchId} />
      <p className="text-xs text-muted-foreground">
        Opcionais. Cravar o número exato vale <strong>+7</strong>; errar,{" "}
        <strong>-1</strong>. Deixe em branco para não apostar.
      </p>

      <div className="grid grid-cols-[1fr_3.5rem_3.5rem] items-center gap-x-2 gap-y-2">
        <span />
        <span className="truncate text-center text-xs font-medium">
          {teamFlag(homeTeam)} {homeTeam}
        </span>
        <span className="truncate text-center text-xs font-medium">
          {teamFlag(awayTeam)} {awayTeam}
        </span>

        {SPECIAL_METRICS.map((m) => (
          <Fragment key={m.key}>
            <span className="text-sm">{m.label}</span>
            <Input
              name={`${m.key}_home`}
              type="number"
              min={0}
              max={99}
              defaultValue={byKey.get(`${m.key}_home`)?.value ?? ""}
              aria-label={`${m.label} ${homeTeam}`}
              className="h-8 px-1 text-center"
            />
            <Input
              name={`${m.key}_away`}
              type="number"
              min={0}
              max={99}
              defaultValue={byKey.get(`${m.key}_away`)?.value ?? ""}
              aria-label={`${m.label} ${awayTeam}`}
              className="h-8 px-1 text-center"
            />
          </Fragment>
        ))}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Mais posse de bola</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              name={POSSESSION}
              value="home"
              defaultChecked={possessionPick === "home"}
            />
            {teamFlag(homeTeam)} {homeTeam}
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              name={POSSESSION}
              value="away"
              defaultChecked={possessionPick === "away"}
            />
            {teamFlag(awayTeam)} {awayTeam}
          </label>
          <label className="flex items-center gap-1.5 text-muted-foreground">
            <input
              type="radio"
              name={POSSESSION}
              value=""
              defaultChecked={!possessionPick}
            />
            Não apostar
          </label>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Salvando..." : "Salvar apostas especiais"}
        </Button>
        {state?.error ? (
          <span className="text-xs text-destructive">{state.error}</span>
        ) : (
          myBets.length > 0 &&
          !pending && (
            <span className="text-xs text-green-700">Apostas salvas ✓</span>
          )
        )}
      </div>
    </form>
  );
}

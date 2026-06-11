"use client";

import { useMemo, useState } from "react";
import { MatchCard, type MatchView } from "./MatchCard";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STAGE_ORDER = [
  "Grupo A",
  "Grupo B",
  "Grupo C",
  "Grupo D",
  "Grupo E",
  "Grupo F",
  "Grupo G",
  "Grupo H",
  "Grupo I",
  "Grupo J",
  "Grupo K",
  "Grupo L",
  "16 avos de final",
  "Oitavas de final",
  "Quartas de final",
  "Semifinal",
  "3º lugar",
  "Final",
];

function stageRank(stage: string): number {
  const i = STAGE_ORDER.indexOf(stage);
  return i === -1 ? STAGE_ORDER.length : i;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function MatchList({ matches }: { matches: MatchView[] }) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("todas");
  const [round, setRound] = useState("todas");
  const [status, setStatus] = useState("todas");
  const [date, setDate] = useState("");

  const stages = useMemo(
    () =>
      [...new Set(matches.map((m) => m.stage))].sort(
        (a, b) => stageRank(a) - stageRank(b)
      ),
    [matches]
  );
  const rounds = useMemo(
    () =>
      [
        ...new Set(
          matches
            .map((m) => m.round)
            .filter((r): r is number => r !== null && r <= 3)
        ),
      ].sort(),
    [matches]
  );

  const q = normalize(query.trim());
  const filtered = matches.filter((m) => {
    if (q && !normalize(`${m.homeTeam} ${m.awayTeam}`).includes(q)) {
      return false;
    }
    if (stage !== "todas" && m.stage !== stage) return false;
    if (round !== "todas" && String(m.round) !== round) return false;
    if (status === "abertas" && !m.isOpen) return false;
    if (status === "encerradas" && m.isOpen) return false;
    if (date && m.kickoffDate !== date) return false;
    return true;
  });

  const groups = useMemo(() => {
    const map = new Map<string, MatchView[]>();
    for (const m of filtered) {
      const list = map.get(m.stage) ?? [];
      list.push(m);
      map.set(m.stage, list);
    }
    return [...map.entries()].sort(([a], [b]) => stageRank(a) - stageRank(b));
  }, [filtered]);

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar time..."
          className="min-w-44 flex-1 bg-card"
        />
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Filtrar por data"
          className="w-fit bg-card"
        />
        <Select value={stage} onValueChange={setStage}>
          <SelectTrigger className="bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as fases</SelectItem>
            {stages.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={round} onValueChange={setRound}>
          <SelectTrigger className="bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as rodadas</SelectItem>
            {rounds.map((r) => (
              <SelectItem key={r} value={String(r)}>
                Rodada {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todos os status</SelectItem>
            <SelectItem value="abertas">Apostas abertas</SelectItem>
            <SelectItem value="encerradas">Encerrados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          Nenhum jogo encontrado com esses filtros.
        </p>
      )}

      {groups.map(([stageName, stageMatches]) => (
        <section key={stageName} className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {stageName}
            <span className="ml-2 font-normal normal-case text-muted-foreground/70">
              {stageMatches.length}{" "}
              {stageMatches.length === 1 ? "jogo" : "jogos"}
            </span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {stageMatches.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

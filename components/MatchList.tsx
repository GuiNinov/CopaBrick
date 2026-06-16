"use client";

import { useMemo, useState } from "react";
import { MatchCard, type MatchView } from "./MatchCard";
import { GroupStandingsTable } from "./GroupStandingsTable";
import type { GroupStandingRow } from "@/lib/group-standings";
import { cn } from "@/lib/utils";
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

const VIEWS = [
  { id: "timeline", label: "Linha do tempo" },
  { id: "grupos", label: "Grupos" },
  { id: "mata-mata", label: "Mata-mata" },
] as const;

type ViewId = (typeof VIEWS)[number]["id"];

function isGroupStage(stage: string): boolean {
  return stage.startsWith("Grupo");
}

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

type Group = { key: string; label: string; matches: MatchView[] };

export function MatchList({
  matches,
  groupStandings,
}: {
  matches: MatchView[];
  groupStandings: Record<string, GroupStandingRow[]>;
}) {
  const [view, setView] = useState<ViewId>("timeline");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("todas");
  const [round, setRound] = useState("todas");
  const [status, setStatus] = useState("todas");
  const [date, setDate] = useState("");

  // Trocar de view zera os filtros que dependem dela (a Fase de uma view não
  // existe na outra; rodada só faz sentido fora do mata-mata).
  function changeView(next: ViewId) {
    setView(next);
    setStage("todas");
    if (next === "mata-mata") setRound("todas");
  }

  // Subconjunto base da view ativa — a Fase e a busca filtram dentro dele.
  const inView = useMemo(
    () =>
      matches.filter((m) => {
        if (view === "grupos") return isGroupStage(m.stage);
        if (view === "mata-mata") return !isGroupStage(m.stage);
        return true;
      }),
    [matches, view]
  );

  const stages = useMemo(
    () =>
      [...new Set(inView.map((m) => m.stage))].sort(
        (a, b) => stageRank(a) - stageRank(b)
      ),
    [inView]
  );
  const rounds = useMemo(
    () =>
      [
        ...new Set(
          inView
            .map((m) => m.round)
            .filter((r): r is number => r !== null && r <= 3)
        ),
      ].sort(),
    [inView]
  );

  const q = normalize(query.trim());
  const filtered = inView.filter((m) => {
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

  const groups: Group[] = useMemo(() => {
    if (view === "timeline") {
      const map = new Map<string, Group>();
      for (const m of filtered) {
        const entry = map.get(m.kickoffDate) ?? {
          key: m.kickoffDate,
          label: m.dayLabel,
          matches: [],
        };
        entry.matches.push(m);
        map.set(m.kickoffDate, entry);
      }
      return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
    }

    const map = new Map<string, Group>();
    for (const m of filtered) {
      const entry = map.get(m.stage) ?? {
        key: m.stage,
        label: m.stage,
        matches: [],
      };
      entry.matches.push(m);
      map.set(m.stage, entry);
    }
    return [...map.values()].sort(
      (a, b) => stageRank(a.key) - stageRank(b.key)
    );
  }, [filtered, view]);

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
        {view !== "mata-mata" && (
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
        )}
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

      <div className="mt-3 inline-flex rounded-lg border bg-card p-0.5">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => changeView(v.id)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition",
              view === v.id
                ? "bg-primary-light text-primary-dark"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          Nenhum jogo encontrado com esses filtros.
        </p>
      )}

      {groups.map((g) => (
        <section key={g.key} className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {g.label}
            <span className="ml-2 font-normal normal-case text-muted-foreground/70">
              {g.matches.length} {g.matches.length === 1 ? "jogo" : "jogos"}
            </span>
          </h2>
          {view === "grupos" && groupStandings[g.key] && (
            <GroupStandingsTable rows={groupStandings[g.key]} />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {g.matches.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

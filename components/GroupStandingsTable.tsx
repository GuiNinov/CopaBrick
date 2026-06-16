import { teamFlag } from "@/lib/flags";
import type { GroupStandingRow } from "@/lib/group-standings";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function diffLabel(diff: number): string {
  return diff > 0 ? `+${diff}` : String(diff);
}

export function GroupStandingsTable({ rows }: { rows: GroupStandingRow[] }) {
  return (
    <div className="mb-3 overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-8 pl-3 text-center">#</TableHead>
            <TableHead>Time</TableHead>
            <TableHead className="text-center">P</TableHead>
            <TableHead className="text-center">J</TableHead>
            <TableHead className="text-center">V</TableHead>
            <TableHead className="text-center">E</TableHead>
            <TableHead className="text-center">D</TableHead>
            <TableHead className="pr-3 text-center">SG</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow
              key={r.team}
              className={i < 2 ? "bg-primary-light/30" : ""}
            >
              <TableCell className="pl-3 text-center text-muted-foreground">
                {i + 1}
              </TableCell>
              <TableCell className="font-medium">
                <span className="mr-1">{teamFlag(r.team)}</span>
                {r.team}
              </TableCell>
              <TableCell className="text-center font-bold">{r.points}</TableCell>
              <TableCell className="text-center text-muted-foreground">
                {r.played}
              </TableCell>
              <TableCell className="text-center text-muted-foreground">
                {r.wins}
              </TableCell>
              <TableCell className="text-center text-muted-foreground">
                {r.draws}
              </TableCell>
              <TableCell className="text-center text-muted-foreground">
                {r.losses}
              </TableCell>
              <TableCell className="pr-3 text-center">
                {diffLabel(r.goalDiff)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

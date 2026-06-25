import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/session";
import { getStandings } from "@/lib/standings";

export const dynamic = "force-dynamic";

const medals = ["🥇", "🥈", "🥉"];

export default async function RankingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const rows = await getStandings();

  return (
    <>
      <Navbar userName={user.name} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Ranking</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pontuação calculada sobre os jogos com resultado lançado. Desempate
          por placares exatos.
        </p>

        <Card className="mt-6 py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 pl-4">#</TableHead>
                  <TableHead>Participante</TableHead>
                  <TableHead className="text-center">
                    Placares exatos
                  </TableHead>
                  <TableHead className="text-center">
                    Jogos pontuados
                  </TableHead>
                  <TableHead className="text-center">Especiais ⭐</TableHead>
                  <TableHead className="pr-4 text-right">Pontos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow
                    key={row.id}
                    className={row.id === user.id ? "bg-primary-light/40" : ""}
                  >
                    <TableCell className="pl-4">
                      {medals[i] ?? i + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      {row.name}
                      {row.id === user.id && (
                        <Badge
                          variant="outline"
                          className="ml-2 border-primary/30 text-primary-dark"
                        >
                          você
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">{row.exact}</TableCell>
                    <TableCell className="text-center">
                      {row.scoredBets}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      {row.specialPoints > 0
                        ? `+${row.specialPoints}`
                        : row.specialPoints}
                    </TableCell>
                    <TableCell className="pr-4 text-right text-base font-bold text-primary">
                      {row.points}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </>
  );
}

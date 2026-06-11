import { Badge } from "@/components/ui/badge";

export function pointsBadge(points: number) {
  if (points === 3)
    return <Badge className="bg-green-600">Placar exato · 3 pts</Badge>;
  if (points === 1)
    return <Badge className="bg-amber-500">Resultado certo · 1 pt</Badge>;
  return <Badge variant="secondary">0 pts</Badge>;
}

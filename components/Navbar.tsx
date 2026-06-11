import Link from "next/link";
import { logout } from "@/lib/actions";
import { Button } from "@/components/ui/button";

export function Navbar({ userName }: { userName: string }) {
  return (
    <header className="sticky top-0 z-10 bg-primary text-primary-foreground shadow-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/jogos" className="text-lg font-bold tracking-tight">
          ⚽ Bolão Brick
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
          >
            <Link href="/jogos">Jogos</Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
          >
            <Link href="/ranking">Ranking</Link>
          </Button>
          <span className="ml-2 hidden text-primary-foreground/80 sm:inline">
            {userName}
          </span>
          <form action={logout}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="ml-2 border-white/40 bg-transparent text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
            >
              Sair
            </Button>
          </form>
        </nav>
      </div>
    </header>
  );
}

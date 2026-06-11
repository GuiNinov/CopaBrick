// Apostas fecham 1 hora antes do início do jogo.
export const BET_CUTOFF_MS = 60 * 60 * 1000;

export function bettingClosesAt(kickoff: Date): Date {
  return new Date(kickoff.getTime() - BET_CUTOFF_MS);
}

export function isBettingOpen(kickoff: Date, now: Date = new Date()): boolean {
  return now < bettingClosesAt(kickoff);
}

"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "./prisma";
import { createSession, destroySession, getCurrentUser } from "./session";
import { isBettingOpen } from "./rules";
import { NUMERIC_BET_TYPES, POSSESSION } from "./special-bets";

export type ActionState = { error?: string } | undefined;

// ---------- Auth ----------

export async function register(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name || !email || !password) {
    return { error: "Preencha todos os campos." };
  }
  if (password.length < 6) {
    return { error: "A senha precisa ter pelo menos 6 caracteres." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Já existe uma conta com esse email." };
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });

  await createSession(user.id);
  redirect("/jogos");
}

export async function login(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Email ou senha incorretos." };
  }

  await createSession(user.id);
  redirect("/jogos");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ---------- Apostas ----------

export async function saveBet(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const matchId = String(formData.get("matchId") ?? "");
  const homeScore = Number(formData.get("homeScore"));
  const awayScore = Number(formData.get("awayScore"));

  if (
    !Number.isInteger(homeScore) ||
    !Number.isInteger(awayScore) ||
    homeScore < 0 ||
    awayScore < 0 ||
    homeScore > 99 ||
    awayScore > 99
  ) {
    return { error: "Placar inválido." };
  }

  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) return { error: "Jogo não encontrado." };
  if (!isBettingOpen(match.kickoff)) {
    return { error: "Apostas encerradas — fecham 1 hora antes do jogo." };
  }

  await prisma.bet.upsert({
    where: { userId_matchId: { userId: user.id, matchId } },
    create: { userId: user.id, matchId, homeScore, awayScore },
    update: { homeScore, awayScore },
  });

  revalidatePath("/jogos");
  revalidatePath(`/jogos/${matchId}`);
  return undefined;
}

// ---------- Apostas Especiais ----------

export async function saveSpecialBets(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const matchId = String(formData.get("matchId") ?? "");
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) return { error: "Jogo não encontrado." };
  if (!isBettingOpen(match.kickoff)) {
    return { error: "Apostas encerradas — fecham 1 hora antes do jogo." };
  }

  const ops = [];

  // Métricas numéricas (valor exato por time). Campo vazio = sem aposta.
  for (const betType of NUMERIC_BET_TYPES) {
    for (const team of ["home", "away"]) {
      const raw = String(formData.get(`${betType}_${team}`) ?? "").trim();
      if (raw === "") {
        ops.push(
          prisma.specialBet.deleteMany({
            where: { userId: user.id, matchId, betType, team },
          })
        );
        continue;
      }
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0 || value > 99) {
        return { error: "Valores especiais devem ser inteiros de 0 a 99." };
      }
      ops.push(
        prisma.specialBet.upsert({
          where: {
            userId_matchId_betType_team: {
              userId: user.id,
              matchId,
              betType,
              team,
            },
          },
          create: { userId: user.id, matchId, betType, team, value },
          update: { value },
        })
      );
    }
  }

  // Posse: um único palpite (time escolhido). Vazio = sem aposta.
  ops.push(
    prisma.specialBet.deleteMany({
      where: { userId: user.id, matchId, betType: POSSESSION },
    })
  );
  const poss = String(formData.get(POSSESSION) ?? "").trim();
  if (poss === "home" || poss === "away") {
    ops.push(
      prisma.specialBet.create({
        data: {
          userId: user.id,
          matchId,
          betType: POSSESSION,
          team: poss,
          value: null,
        },
      })
    );
  }

  await prisma.$transaction(ops);

  revalidatePath("/jogos");
  revalidatePath(`/jogos/${matchId}`);
  revalidatePath("/ranking");
  return undefined;
}


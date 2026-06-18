# ⚽ Bolão Brick

App do bolão da Copa da Brick. Multi-usuário, com apostas por jogo e ranking automático.

**Produção**: https://web-production-30e6.up.railway.app (Railway, projeto `bolao-brick`, serviço `web`; banco Postgres no Supabase via session pooler `aws-1-us-west-2` — a conexão direta do Supabase é só IPv6 e não funciona da Railway/local). Deploy: `railway up`. Variáveis: `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `APP_URL`, `SLACK_WEBHOOK_URL`, `COPA_SYNC_INTERVAL_MIN`, `ESPN_SYNC_INTERVAL_MIN`.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- SQLite + Prisma
- Autenticação por email/senha com cookie de sessão (JWT)

## Como rodar

```bash
npm install
npx prisma migrate dev   # cria o banco SQLite
npm run dev              # http://localhost:3000
```

Antes de subir em produção, troque o `SESSION_SECRET` no `.env`.

## Como funciona

- **Cadastro**: qualquer pessoa cria conta em `/cadastro`.
- **Jogos** (`/jogos`): lista os jogos agrupados por grupo/fase, com busca por time e filtros de fase, rodada e status. Cada card leva à página do jogo.
- **Página do jogo** (`/jogos/[id]`): é onde a aposta acontece, e muda conforme o momento:
  1. **Apostas abertas**: formulário de palpite, editável até **1 hora antes do início** (regra em `lib/rules.ts`). Ninguém vê o palpite dos outros nessa fase.
  2. **Apostas fechadas**: os palpites de todos os participantes ficam visíveis.
  3. **Jogo encerrado**: placar final, pontos de cada participante e resumo (quantos cravaram, quantos acertaram o resultado).
- **Pontuação**:
  - Placar exato: **3 pontos**
  - Acertou o resultado (vitória/empate/derrota): **1 ponto**
- **Ranking** (`/ranking`): classificação geral, com desempate por número de placares exatos.

Regras de pontuação ficam em `lib/scoring.ts` se quiser ajustar os valores.

## Tabela da Copa 2026

Os jogos vêm do feed público do fixturedownload.com, com nomes traduzidos e bandeiras (`lib/flags.ts`).

- **Sync automático**: o servidor puxa o feed a cada 30 minutos (`instrumentation.ts`) — resultados encerrados e os confrontos do mata-mata entram sozinhos. Configure com `COPA_SYNC_INTERVAL_MIN` no `.env` (0 desliga).
- **Sync manual**: `npm run import:copa`. Também serve para corrigir um resultado na mão: edite direto no banco (`npx prisma studio`) — o sync não sobrescreve resultado já preenchido.

## Resultados rápidos e placar ao vivo (ESPN)

O feed do fixturedownload demora horas para publicar o placar. Para resultado quase em tempo real, usamos a API pública e gratuita da ESPN (`scripts/espn-sync.mjs`), sem chave. O fixturedownload segue como fonte da tabela/calendário; a ESPN só atualiza resultado e estado ao vivo.

- **Loop rápido**: a cada `ESPN_SYNC_INTERVAL_MIN` minutos (padrão 2; 0 desliga). Só chama a ESPN quando há jogo na janela ativa (do início até ~4h depois), então fica ocioso fora dos horários de jogo.
- **Ao vivo na tela**: enquanto o jogo rola, os cards e a página do jogo mostram `🔴 AO VIVO {minuto}` com o placar parcial; a tela se atualiza sozinha (`components/LiveRefresher.tsx`, via `router.refresh`). O resultado final continua em `homeScore/awayScore`, e o placar ao vivo fica em campos `live*` separados (válidos só enquanto recentes).
- **Sync manual**: `npm run import:espn`.
- Os jogos são casados por horário de início + nomes dos times (a ESPN usa inglês). Resultado lançado na mão não é sobrescrito.

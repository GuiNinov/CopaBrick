// Tarefas de fundo do servidor:
//
// Loop lento (COPA_SYNC_INTERVAL_MIN, padrão 30; 0 desliga):
// - sincroniza tabela/calendário da Copa com o feed do fixturedownload
// - dispara notificações no Slack (digest diário e apostas fechando),
//   se SLACK_WEBHOOK_URL estiver configurada
//
// Loop rápido (ESPN_SYNC_INTERVAL_MIN, padrão 2; 0 desliga):
// - resultado rápido e placar ao vivo via ESPN; só chama a API quando há
//   jogo na janela ativa, então fora dos horários de jogo fica ocioso.

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { prisma } = await import("./lib/prisma");

  const copaIntervalMin = Number(process.env.COPA_SYNC_INTERVAL_MIN ?? "30");
  if (copaIntervalMin && copaIntervalMin > 0) {
    const { syncCopa } = await import("./scripts/copa-sync.mjs");
    const { runSlackNotifications } = await import("./lib/notifications");

    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      try {
        const { created, updated, skipped } = await syncCopa(prisma);
        console.log(
          `[copa-sync] ok: ${created} criados, ${updated} atualizados, ${skipped} pulados`
        );
      } catch (err) {
        console.error("[copa-sync] falhou:", err);
      }
      try {
        await runSlackNotifications();
      } catch (err) {
        console.error("[slack] notificações falharam:", err);
      }
      running = false;
    };

    run();
    setInterval(run, copaIntervalMin * 60 * 1000).unref();
    console.log(`[copa-sync] agendado a cada ${copaIntervalMin} min`);
  } else {
    console.log("[copa-sync] desligado (COPA_SYNC_INTERVAL_MIN=0)");
  }

  const espnIntervalMin = Number(process.env.ESPN_SYNC_INTERVAL_MIN ?? "2");
  if (espnIntervalMin && espnIntervalMin > 0) {
    const { syncEspn } = await import("./scripts/espn-sync.mjs");

    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      try {
        const { live, finished, calls } = await syncEspn(prisma);
        if (calls > 0) {
          console.log(
            `[espn-sync] ok: ${live} ao vivo, ${finished} encerrados (${calls} chamadas)`
          );
        }
      } catch (err) {
        console.error("[espn-sync] falhou:", err);
      }
      running = false;
    };

    run();
    setInterval(run, espnIntervalMin * 60 * 1000).unref();
    console.log(`[espn-sync] agendado a cada ${espnIntervalMin} min`);
  } else {
    console.log("[espn-sync] desligado (ESPN_SYNC_INTERVAL_MIN=0)");
  }
}

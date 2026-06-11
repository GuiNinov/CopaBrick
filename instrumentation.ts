// Tarefas de fundo do servidor, a cada COPA_SYNC_INTERVAL_MIN minutos
// (padrão 30; 0 desliga):
// - sincroniza tabela/resultados da Copa com o feed
// - dispara notificações no Slack (digest diário e apostas fechando),
//   se SLACK_WEBHOOK_URL estiver configurada

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const intervalMin = Number(process.env.COPA_SYNC_INTERVAL_MIN ?? "30");
  if (!intervalMin || intervalMin < 0) {
    console.log("[copa-sync] desligado (COPA_SYNC_INTERVAL_MIN=0)");
    return;
  }

  const { prisma } = await import("./lib/prisma");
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
  setInterval(run, intervalMin * 60 * 1000).unref();
  console.log(`[copa-sync] agendado a cada ${intervalMin} min`);
}

// Envio de mensagens para o Slack via Incoming Webhook.
// Sem SLACK_WEBHOOK_URL configurada, vira no-op (app funciona normal).

export async function sendSlack(text: string): Promise<boolean> {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return false;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    console.error(`[slack] falha ao enviar: HTTP ${res.status}`);
  }
  return res.ok;
}

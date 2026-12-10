import "server-only";

/**
 * Verify the shared secret that n8n (or any trusted caller) must send to trigger
 * a cron endpoint. The secret lives in N8N_WEBHOOK_SECRET and is sent as the
 * "x-webhook-secret" header. This keeps the cron endpoints private.
 */
export function verifyWebhookSecret(req: Request): boolean {
  const provided = req.headers.get("x-webhook-secret");
  const expected = process.env.N8N_WEBHOOK_SECRET;
  return !!expected && !!provided && provided === expected;
}

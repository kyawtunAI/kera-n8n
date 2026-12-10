import "server-only";
import { Resend } from "resend";

export type NotifyResult = { ok: true } | { ok: false; error: string };

/** Send a Telegram message using a user's own bot token. */
export async function sendTelegram(
  token: string,
  chatId: string,
  text: string
): Promise<NotifyResult> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      description?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || `Telegram error ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export function emailConfigured(): boolean {
  const key = process.env.RESEND_API_KEY ?? "";
  return key.length > 0 && !key.includes("xxxx");
}

function emailFrom(): string {
  const from = process.env.EMAIL_FROM ?? "";
  // Fall back to Resend's shared test sender until a real domain is verified.
  if (!from || from.includes("yourdomain")) return "K-Era SubscriptionAI <onboarding@resend.dev>";
  return from;
}

/** Send an email alert via Resend (to the user's chosen address). */
export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<NotifyResult> {
  if (!emailConfigured()) {
    return { ok: false, error: "Email isn't configured yet — add RESEND_API_KEY to .env" };
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({ from: emailFrom(), to, subject, html });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

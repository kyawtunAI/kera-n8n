"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type SettingsDTO = {
  telegramConfigured: boolean;
  telegramChatId: string;
  telegramAlertsEnabled: boolean;
  alertEmail: string;
  emailAlertsEnabled: boolean;
  currency: string;
};

type Msg = { type: "ok" | "err"; text: string } | null;

export default function SettingsManager({ settings }: { settings: SettingsDTO }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [chatId, setChatId] = useState(settings.telegramChatId);
  const [tgEnabled, setTgEnabled] = useState(settings.telegramAlertsEnabled);
  const [email, setEmail] = useState(settings.alertEmail);
  const [emailEnabled, setEmailEnabled] = useState(settings.emailAlertsEnabled);
  const [currency, setCurrency] = useState(settings.currency);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [tgTest, setTgTest] = useState<Msg>(null);
  const [emailTest, setEmailTest] = useState<Msg>(null);
  const [busy, setBusy] = useState<"tg" | "email" | null>(null);

  async function save(): Promise<boolean> {
    const payload: Record<string, unknown> = {
      telegramChatId: chatId,
      telegramAlertsEnabled: tgEnabled,
      alertEmail: email,
      emailAlertsEnabled: emailEnabled,
      currency,
    };
    if (token.trim()) payload.telegramBotToken = token.trim();

    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setMsg({ type: "err", text: d.error ?? "Could not save settings" });
      return false;
    }
    setToken("");
    return true;
  }

  async function onSave() {
    setSaving(true);
    setMsg(null);
    const ok = await save();
    setSaving(false);
    if (ok) {
      setMsg({ type: "ok", text: "Settings saved." });
      router.refresh();
    }
  }

  async function testTelegram() {
    setBusy("tg");
    setTgTest(null);
    const ok = await save();
    if (ok) {
      const res = await fetch("/api/settings/test-telegram", { method: "POST" });
      const d = await res.json().catch(() => ({}));
      setTgTest(res.ok ? { type: "ok", text: "Test sent — check Telegram." } : { type: "err", text: d.error ?? "Failed" });
      router.refresh();
    }
    setBusy(null);
  }

  async function testEmail() {
    setBusy("email");
    setEmailTest(null);
    const ok = await save();
    if (ok) {
      const res = await fetch("/api/settings/test-email", { method: "POST" });
      const d = await res.json().catch(() => ({}));
      setEmailTest(res.ok ? { type: "ok", text: "Test email sent — check your inbox (and spam)." } : { type: "err", text: d.error ?? "Failed" });
    }
    setBusy(null);
  }

  async function disconnectTelegram() {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearTelegramToken: true }),
    });
    setTgTest(null);
    router.refresh();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Connect your Telegram bot and choose where email alerts are sent.
        </p>
      </div>

      {/* Telegram */}
      <section className="card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Telegram alerts</h2>
          {settings.telegramConfigured ? (
            <span className="rounded-full border border-ok/40 bg-ok/10 px-2 py-0.5 text-xs text-ok">Connected</span>
          ) : (
            <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-muted">Not connected</span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Bot token</label>
            <input
              className="input"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={settings.telegramConfigured ? "•••••• (leave blank to keep)" : "123456:ABC-DEF…"}
            />
          </div>
          <div>
            <label className="label">Chat ID</label>
            <input
              className="input"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="e.g. 6329340868"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={tgEnabled} onChange={(e) => setTgEnabled(e.target.checked)} />
          Enable Telegram alerts
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-ghost text-sm" onClick={testTelegram} disabled={busy === "tg"}>
            {busy === "tg" ? "Sending…" : "Send test message"}
          </button>
          {settings.telegramConfigured && (
            <button type="button" className="btn btn-ghost text-sm text-crit" onClick={disconnectTelegram}>
              Disconnect
            </button>
          )}
          {tgTest && (
            <span className={tgTest.type === "ok" ? "text-sm text-ok" : "text-sm text-crit"}>{tgTest.text}</span>
          )}
        </div>

        <details className="rounded-lg border border-border bg-surface-2 p-4 text-sm text-muted">
          <summary className="cursor-pointer font-medium text-[var(--text)]">
            How to set up a Telegram bot
          </summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li>In Telegram, open <b>@BotFather</b> → send <code>/newbot</code> → follow the prompts.</li>
            <li>Copy the <b>bot token</b> it gives you (looks like <code>123456:ABC-DEF…</code>) and paste it above.</li>
            <li>Send any message to <b>your new bot</b> so it can message you back.</li>
            <li>Get your <b>Chat ID</b>: message <b>@userinfobot</b> — it replies with your numeric ID. Paste it above.</li>
            <li>Click <b>Send test message</b> to confirm it works.</li>
          </ol>
        </details>
      </section>

      {/* Email */}
      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Email alerts</h2>
        <div>
          <label className="label">Send alerts to</label>
          <input
            className="input sm:max-w-sm"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} />
          Enable email alerts
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-ghost text-sm" onClick={testEmail} disabled={busy === "email"}>
            {busy === "email" ? "Sending…" : "Send test email"}
          </button>
          {emailTest && (
            <span className={emailTest.type === "ok" ? "text-sm text-ok" : "text-sm text-crit"}>{emailTest.text}</span>
          )}
        </div>
        <p className="text-xs text-muted">
          Emails are sent by the app (via Resend) — you don&apos;t connect a Gmail account. Add
          <code className="mx-1">RESEND_API_KEY</code> to <code>.env</code> to enable sending.
        </p>
      </section>

      {/* General */}
      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">General</h2>
        <div>
          <label className="label">Default currency</label>
          <input
            className="input sm:max-w-[160px]"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            placeholder="USD"
          />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
        {msg && (
          <span className={msg.type === "ok" ? "text-sm text-ok" : "text-sm text-crit"}>{msg.text}</span>
        )}
      </div>
    </div>
  );
}

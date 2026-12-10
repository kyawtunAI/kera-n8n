import "server-only";
import type { Prisma, Subscription } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";
import { sendTelegram, sendEmail } from "@/lib/notify";
import { getDashboardData } from "@/lib/dashboard";
import { formatMoney } from "@/lib/money";

type UserWithSettings = Prisma.UserGetPayload<{ include: { settings: true } }>;

// Escape user-provided strings for HTML / Telegram-HTML output.
function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function ym(d: Date): string {
  return d.toISOString().slice(0, 7); // YYYY-MM
}
function prevYm(d: Date): string {
  return ym(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)));
}

/** Deliver an alert over whichever channels the user has enabled. */
async function deliver(
  user: UserWithSettings,
  subject: string,
  telegramHtml: string,
  emailHtml: string
): Promise<{ telegram: boolean; email: boolean }> {
  const s = user.settings;
  const out = { telegram: false, email: false };
  if (!s) return out;

  if (s.telegramAlertsEnabled && s.telegramBotToken && s.telegramChatId) {
    const r = await sendTelegram(decrypt(s.telegramBotToken), s.telegramChatId, telegramHtml);
    out.telegram = r.ok;
  }
  if (s.emailAlertsEnabled && s.alertEmail) {
    const r = await sendEmail(s.alertEmail, subject, emailHtml);
    out.email = r.ok;
  }
  return out;
}

function emailWrap(title: string, bodyHtml: string): string {
  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px">
    <h2 style="margin:0 0 12px">${esc(title)}</h2>${bodyHtml}
    <p style="margin-top:20px;color:#888;font-size:12px">Sent by K-Era SubscriptionAI</p></div>`;
}

// ---------------------------------------------------------------------------
// Registration alert (fired immediately when a new subscription is added)
// ---------------------------------------------------------------------------
/**
 * Send a Telegram notification that a new subscription was registered.
 * Best-effort: returns quietly if the user hasn't enabled Telegram alerts, and
 * callers should not let a failure here block the registration itself.
 */
export async function sendRegistrationAlert(
  userId: string,
  sub: Subscription
): Promise<{ telegram: boolean }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { settings: true },
  });
  const s = user?.settings;
  if (!s || !s.telegramAlertsEnabled || !s.telegramBotToken || !s.telegramChatId) {
    return { telegram: false };
  }

  const renewal = sub.renewalDate
    ? `\nRenews: ${sub.renewalDate.toISOString().slice(0, 10)}`
    : "";
  const text =
    `🆕 <b>New subscription registered</b>\n\n` +
    `<b>${esc(sub.serviceName)}</b>${sub.department ? ` · ${esc(sub.department)}` : ""}\n` +
    `Cost: ${formatMoney(Number(sub.monthlyCost), sub.currency)}/mo${renewal}`;

  const r = await sendTelegram(decrypt(s.telegramBotToken), s.telegramChatId, text);
  return { telegram: r.ok };
}

// ---------------------------------------------------------------------------
// Budget check (daily)
// ---------------------------------------------------------------------------
export async function runBudgetCheck() {
  const users = await prisma.user.findMany({ include: { settings: true } });
  let alertedUsers = 0;
  let delivered = 0;

  for (const u of users) {
    const data = await getDashboardData(u.id);
    const flagged = data.departments.filter((d) => d.pct >= 70);
    if (flagged.length === 0) continue;

    const emoji = (st: string) => (st === "over" ? "🔴" : "🟠");
    const tgLines = flagged
      .map(
        (d) =>
          `${emoji(d.status)} <b>${esc(d.name)}</b>: ${formatMoney(d.spent, d.currency)} / ${formatMoney(
            d.budget,
            d.currency
          )} (${Math.round(d.pct)}%)`
      )
      .join("\n");
    const htmlRows = flagged
      .map(
        (d) =>
          `<li>${emoji(d.status)} <b>${esc(d.name)}</b>: ${formatMoney(d.spent, d.currency)} / ${formatMoney(
            d.budget,
            d.currency
          )} (${Math.round(d.pct)}%)</li>`
      )
      .join("");

    const res = await deliver(
      u,
      "K-Era SubscriptionAI — Budget alert",
      `⚠️ <b>Budget alert</b>\n\n${tgLines}`,
      emailWrap("⚠️ Budget alert", `<ul>${htmlRows}</ul>`)
    );
    if (res.telegram || res.email) delivered++;
    alertedUsers++;
  }
  return { usersProcessed: users.length, usersAlerted: alertedUsers, delivered };
}

// ---------------------------------------------------------------------------
// Renewal check (daily)
// ---------------------------------------------------------------------------
function renewalBucket(daysUntil: number): { type: string; label: string } | null {
  if (daysUntil < 0) return { type: "expired", label: "Expired" };
  if (daysUntil <= 1) return { type: "urgent_1d", label: "Renews within 1 day" };
  if (daysUntil <= 7) return { type: "reminder_7d", label: "Renews within 7 days" };
  if (daysUntil <= 30) return { type: "upcoming_30d", label: "Renews within 30 days" };
  return null;
}

export async function runRenewalCheck() {
  const users = await prisma.user.findMany({ include: { settings: true } });
  const now = new Date();
  let created = 0;
  let delivered = 0;

  for (const u of users) {
    const subs = await prisma.subscription.findMany({
      where: { userId: u.id, status: "active", renewalDate: { not: null } },
    });

    for (const sub of subs) {
      const rd = sub.renewalDate as Date;
      const daysUntil = Math.ceil((rd.getTime() - now.getTime()) / 86_400_000);
      const bucket = renewalBucket(daysUntil);
      if (!bucket) continue;

      // Dedup: notify once per (subscription, bucket).
      const existing = await prisma.renewalHistory.findFirst({
        where: { subscriptionId: sub.id, alertType: bucket.type },
      });
      if (existing) continue;

      await prisma.renewalHistory.create({
        data: {
          userId: u.id,
          subscriptionId: sub.id,
          serviceName: sub.serviceName,
          department: sub.department,
          renewalDate: rd,
          daysUntil,
          alertType: bucket.type,
          status: "notified",
        },
      });
      created++;

      const dateStr = rd.toISOString().slice(0, 10);
      const res = await deliver(
        u,
        `K-Era SubscriptionAI — ${bucket.label}: ${sub.serviceName}`,
        `🔔 <b>${esc(bucket.label)}</b>\n\n<b>${esc(sub.serviceName)}</b>${
          sub.department ? ` · ${esc(sub.department)}` : ""
        }\nRenews: ${dateStr} (${daysUntil < 0 ? "overdue" : `in ${daysUntil} day(s)`})\nCost: ${formatMoney(
          Number(sub.monthlyCost),
          sub.currency
        )}/mo`,
        emailWrap(
          `🔔 ${bucket.label}`,
          `<p><b>${esc(sub.serviceName)}</b>${sub.department ? ` · ${esc(sub.department)}` : ""}<br/>
           Renews: ${dateStr} (${daysUntil < 0 ? "overdue" : `in ${daysUntil} day(s)`})<br/>
           Cost: ${formatMoney(Number(sub.monthlyCost), sub.currency)}/mo</p>`
        )
      );
      if (res.telegram || res.email) delivered++;
    }
  }
  return { usersProcessed: users.length, renewalsCreated: created, delivered };
}

// ---------------------------------------------------------------------------
// Monthly report (1st of month)
// ---------------------------------------------------------------------------
export async function runMonthlyReport() {
  const users = await prisma.user.findMany({ include: { settings: true } });
  const now = new Date();
  const month = ym(now);
  const prevMonth = prevYm(now);
  let reported = 0;
  let delivered = 0;

  for (const u of users) {
    const data = await getDashboardData(u.id);
    if (data.totalCount === 0) continue;

    // Snapshot this month's spend (idempotent: replace any existing rows for the month).
    await prisma.expenseHistory.deleteMany({ where: { userId: u.id, month } });
    const rows: Prisma.ExpenseHistoryCreateManyInput[] = [
      { userId: u.id, month, scopeType: "total", scopeName: "ALL", amount: data.monthlySpend, currency: data.currency },
      ...data.departments.map((d) => ({
        userId: u.id, month, scopeType: "department", scopeName: d.name, amount: d.spent, currency: data.currency,
      })),
      ...data.categories.map((c) => ({
        userId: u.id, month, scopeType: "category", scopeName: c.name, amount: c.amount, currency: data.currency,
      })),
    ];
    await prisma.expenseHistory.createMany({ data: rows });

    // Compare with previous month.
    const prev = await prisma.expenseHistory.findFirst({
      where: { userId: u.id, month: prevMonth, scopeType: "total" },
    });
    const prevTotal = prev ? Number(prev.amount) : null;
    let change = "";
    if (prevTotal !== null && prevTotal > 0) {
      const pct = ((data.monthlySpend - prevTotal) / prevTotal) * 100;
      change = `${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}% vs ${prevMonth}`;
    }

    const catLines = data.categories
      .map((c) => `• ${esc(c.name)}: ${formatMoney(c.amount, data.currency)}`)
      .join("\n");
    const catHtml = data.categories
      .map((c) => `<li>${esc(c.name)}: ${formatMoney(c.amount, data.currency)}</li>`)
      .join("");

    const res = await deliver(
      u,
      `K-Era SubscriptionAI — Monthly report ${month}`,
      `📊 <b>Monthly report — ${month}</b>\n\nMonthly spend: <b>${formatMoney(
        data.monthlySpend,
        data.currency
      )}</b>\nAnnualised: ${formatMoney(data.annualSpend, data.currency)}\nActive subs: ${
        data.activeCount
      }\nUpcoming renewals (30d): ${data.upcomingCount}${change ? `\n${change}` : ""}\n\n<b>By category</b>\n${catLines}`,
      emailWrap(
        `📊 Monthly report — ${month}`,
        `<p>Monthly spend: <b>${formatMoney(data.monthlySpend, data.currency)}</b><br/>
         Annualised: ${formatMoney(data.annualSpend, data.currency)}<br/>
         Active subscriptions: ${data.activeCount}<br/>
         Upcoming renewals (30d): ${data.upcomingCount}${change ? `<br/>${change}` : ""}</p>
         <p><b>By category</b></p><ul>${catHtml}</ul>`
      )
    );
    if (res.telegram || res.email) delivered++;
    reported++;
  }
  return { usersProcessed: users.length, usersReported: reported, delivered, month };
}

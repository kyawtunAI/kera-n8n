import { NextResponse } from "next/server";
import { Prisma, type UserSettings } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized, badRequest } from "@/lib/api";
import { settingsSchema } from "@/lib/validation";
import { encrypt } from "@/lib/crypto";

function toDTO(s: UserSettings | null) {
  return {
    telegramConfigured: !!s?.telegramBotToken,
    telegramChatId: s?.telegramChatId ?? "",
    telegramAlertsEnabled: s?.telegramAlertsEnabled ?? false,
    alertEmail: s?.alertEmail ?? "",
    emailAlertsEnabled: s?.emailAlertsEnabled ?? true,
    currency: s?.currency ?? "USD",
  };
}

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();
  const s = await prisma.userSettings.findUnique({ where: { userId } });
  return NextResponse.json({ settings: toDTO(s) });
}

export async function PATCH(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const body = await req.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.flatten());
  const p = parsed.data;

  const data: Prisma.UserSettingsUpdateInput = {};
  if (p.telegramChatId !== undefined) data.telegramChatId = p.telegramChatId || null;
  if (p.telegramAlertsEnabled !== undefined) data.telegramAlertsEnabled = p.telegramAlertsEnabled;
  if (p.alertEmail !== undefined) data.alertEmail = p.alertEmail || null;
  if (p.emailAlertsEnabled !== undefined) data.emailAlertsEnabled = p.emailAlertsEnabled;
  if (p.currency !== undefined) data.currency = p.currency;
  if (p.clearTelegramToken) data.telegramBotToken = null;
  else if (p.telegramBotToken) data.telegramBotToken = encrypt(p.telegramBotToken);

  const s = await prisma.userSettings.upsert({
    where: { userId },
    update: data,
    create: {
      user: { connect: { id: userId } },
      telegramChatId: p.telegramChatId || null,
      telegramAlertsEnabled: p.telegramAlertsEnabled ?? false,
      alertEmail: p.alertEmail || null,
      emailAlertsEnabled: p.emailAlertsEnabled ?? true,
      currency: p.currency ?? "USD",
      telegramBotToken:
        !p.clearTelegramToken && p.telegramBotToken ? encrypt(p.telegramBotToken) : null,
    },
  });

  return NextResponse.json({ settings: toDTO(s) });
}

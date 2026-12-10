import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized } from "@/lib/api";
import { decrypt } from "@/lib/crypto";
import { sendTelegram } from "@/lib/notify";

export async function POST() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const s = await prisma.userSettings.findUnique({ where: { userId } });
  if (!s?.telegramBotToken || !s.telegramChatId) {
    return NextResponse.json(
      { error: "Add a bot token and chat ID first, then save." },
      { status: 400 }
    );
  }

  const result = await sendTelegram(
    decrypt(s.telegramBotToken),
    s.telegramChatId,
    "✅ <b>K-Era SubscriptionAI</b> test message — your Telegram alerts are connected."
  );
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}

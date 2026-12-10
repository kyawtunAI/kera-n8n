import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SettingsManager from "@/components/SettingsManager";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const s = await prisma.userSettings.findUnique({ where: { userId: session.userId } });

  return (
    <SettingsManager
      settings={{
        telegramConfigured: !!s?.telegramBotToken,
        telegramChatId: s?.telegramChatId ?? "",
        telegramAlertsEnabled: s?.telegramAlertsEnabled ?? false,
        alertEmail: s?.alertEmail ?? "",
        emailAlertsEnabled: s?.emailAlertsEnabled ?? true,
        currency: s?.currency ?? "USD",
      }}
    />
  );
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized } from "@/lib/api";
import { sendEmail } from "@/lib/notify";

export async function POST() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const s = await prisma.userSettings.findUnique({ where: { userId } });
  if (!s?.alertEmail) {
    return NextResponse.json({ error: "Set an alert email first, then save." }, { status: 400 });
  }

  const result = await sendEmail(
    s.alertEmail,
    "K-Era SubscriptionAI — test alert",
    `<div style="font-family:system-ui,sans-serif">
       <h2>✅ Your email alerts are connected</h2>
       <p>This is a test from <b>K-Era SubscriptionAI</b>. Budget, renewal and monthly report
       emails will arrive at this address.</p>
     </div>`
  );
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { verifyWebhookSecret } from "@/lib/webhook";
import { runBudgetCheck } from "@/lib/alerts";

export async function POST(req: Request) {
  if (!verifyWebhookSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runBudgetCheck();
  return NextResponse.json({ ok: true, job: "budget", ...summary });
}

import { NextResponse } from "next/server";
import { verifyWebhookSecret } from "@/lib/webhook";
import { runRenewalCheck } from "@/lib/alerts";

export async function POST(req: Request) {
  if (!verifyWebhookSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runRenewalCheck();
  return NextResponse.json({ ok: true, job: "renewals", ...summary });
}

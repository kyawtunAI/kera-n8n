import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized, badRequest, parseDate } from "@/lib/api";
import { subscriptionSchema } from "@/lib/validation";
import { toSubDTO } from "@/lib/serialize";
import { toMonthly, type Cycle } from "@/lib/money";
import { sendRegistrationAlert } from "@/lib/alerts";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const subs = await prisma.subscription.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ subscriptions: subs.map(toSubDTO) });
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const body = await req.json().catch(() => null);
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.flatten());

  const d = parsed.data;
  const sub = await prisma.subscription.create({
    data: {
      userId,
      serviceName: d.serviceName,
      provider: d.provider || null,
      category: d.category,
      department: d.department || null,
      owner: d.owner || null,
      plan: d.plan || null,
      billingCycle: d.billingCycle,
      monthlyCost: toMonthly(d.amount, d.billingCycle as Cycle),
      currency: d.currency,
      renewalDate: parseDate(d.renewalDate),
      startDate: parseDate(d.startDate),
      autoRenew: d.autoRenew,
      status: d.status,
      notes: d.notes || null,
    },
  });

  // Best-effort Telegram alert — never block registration if it fails.
  try {
    await sendRegistrationAlert(userId, sub);
  } catch {
    // ignore: notification is optional
  }

  return NextResponse.json({ subscription: toSubDTO(sub) }, { status: 201 });
}

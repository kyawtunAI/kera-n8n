import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized, badRequest, notFound, parseDate } from "@/lib/api";
import { subscriptionSchema } from "@/lib/validation";
import { toMonthly, type Cycle } from "@/lib/money";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.flatten());

  const d = parsed.data;
  // Ownership is enforced by matching userId in the where clause.
  const res = await prisma.subscription.updateMany({
    where: { id, userId },
    data: {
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
  if (res.count === 0) return notFound();
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const { id } = await ctx.params;
  const res = await prisma.subscription.deleteMany({ where: { id, userId } });
  if (res.count === 0) return notFound();
  return NextResponse.json({ ok: true });
}

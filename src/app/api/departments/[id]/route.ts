import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized, badRequest, notFound } from "@/lib/api";
import { departmentSchema } from "@/lib/validation";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = departmentSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.flatten());

  const d = parsed.data;
  try {
    const res = await prisma.department.updateMany({
      where: { id, userId },
      data: { name: d.name, monthlyBudget: d.monthlyBudget, currency: d.currency },
    });
    if (res.count === 0) return notFound();
    return NextResponse.json({ ok: true });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "A department with that name already exists" }, { status: 409 });
    }
    throw e;
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const { id } = await ctx.params;
  const res = await prisma.department.deleteMany({ where: { id, userId } });
  if (res.count === 0) return notFound();
  return NextResponse.json({ ok: true });
}

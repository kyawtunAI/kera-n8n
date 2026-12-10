import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, unauthorized, badRequest } from "@/lib/api";
import { departmentSchema } from "@/lib/validation";
import { toDeptDTO } from "@/lib/serialize";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const depts = await prisma.department.findMany({
    where: { userId },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ departments: depts.map(toDeptDTO) });
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const body = await req.json().catch(() => null);
  const parsed = departmentSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.flatten());

  const d = parsed.data;
  try {
    const dept = await prisma.department.create({
      data: { userId, name: d.name, monthlyBudget: d.monthlyBudget, currency: d.currency },
    });
    return NextResponse.json({ department: toDeptDTO(dept) }, { status: 201 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "A department with that name already exists" }, { status: 409 });
    }
    throw e;
  }
}

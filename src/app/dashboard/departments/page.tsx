import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toDeptDTO } from "@/lib/serialize";
import DepartmentsManager from "@/components/DepartmentsManager";

export default async function DepartmentsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const depts = await prisma.department.findMany({
    where: { userId: session.userId },
    orderBy: { name: "asc" },
  });

  return <DepartmentsManager departments={depts.map(toDeptDTO)} />;
}

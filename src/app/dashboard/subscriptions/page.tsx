import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toSubDTO, toDeptDTO } from "@/lib/serialize";
import SubscriptionsManager from "@/components/SubscriptionsManager";

export default async function SubscriptionsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [subs, depts] = await Promise.all([
    prisma.subscription.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.department.findMany({
      where: { userId: session.userId },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <SubscriptionsManager
      subscriptions={subs.map(toSubDTO)}
      departments={depts.map(toDeptDTO)}
    />
  );
}

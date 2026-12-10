import "server-only";
import { prisma } from "@/lib/prisma";

export type DeptUsage = {
  name: string;
  budget: number;
  spent: number;
  pct: number;
  status: "ok" | "warning" | "over";
  currency: string;
};

export type RenewalRow = {
  id: string;
  serviceName: string;
  department: string;
  renewalDate: string;
  daysUntil: number;
  monthlyCost: number;
  currency: string;
};

export type CategoryRow = { name: string; amount: number };

export type DashboardData = {
  currency: string;
  monthlySpend: number;
  annualSpend: number;
  activeCount: number;
  totalCount: number;
  upcomingCount: number;
  overBudgetCount: number;
  departments: DeptUsage[];
  categories: CategoryRow[];
  renewals: RenewalRow[];
};

function budgetStatus(pct: number): DeptUsage["status"] {
  if (pct >= 100) return "over";
  if (pct >= 70) return "warning";
  return "ok";
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [subs, depts, settings] = await Promise.all([
    prisma.subscription.findMany({ where: { userId } }),
    prisma.department.findMany({ where: { userId }, orderBy: { name: "asc" } }),
    prisma.userSettings.findUnique({ where: { userId } }),
  ]);

  const currency = settings?.currency ?? "USD";
  const active = subs.filter((s) => s.status === "active");
  const monthlySpend = active.reduce((sum, s) => sum + Number(s.monthlyCost), 0);

  // Spend per department (by name match).
  const spentByDept = new Map<string, number>();
  for (const s of active) {
    const d = (s.department ?? "").trim();
    if (!d) continue;
    spentByDept.set(d, (spentByDept.get(d) ?? 0) + Number(s.monthlyCost));
  }

  const departments: DeptUsage[] = depts.map((d) => {
    const spent = spentByDept.get(d.name) ?? 0;
    const budget = Number(d.monthlyBudget);
    const pct = budget > 0 ? (spent / budget) * 100 : spent > 0 ? 999 : 0;
    return { name: d.name, budget, spent, pct, status: budgetStatus(pct), currency: d.currency };
  });
  const overBudgetCount = departments.filter((d) => d.status === "over").length;

  // Spend per category.
  const byCat = new Map<string, number>();
  for (const s of active) {
    byCat.set(s.category, (byCat.get(s.category) ?? 0) + Number(s.monthlyCost));
  }
  const categories: CategoryRow[] = [...byCat.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  // Upcoming renewals within 30 days (future).
  const now = new Date();
  const renewals: RenewalRow[] = active
    .filter((s) => s.renewalDate)
    .map((s) => {
      const rd = s.renewalDate as Date;
      const daysUntil = Math.ceil((rd.getTime() - now.getTime()) / 86_400_000);
      return {
        id: s.id,
        serviceName: s.serviceName,
        department: s.department ?? "",
        renewalDate: rd.toISOString().slice(0, 10),
        daysUntil,
        monthlyCost: Number(s.monthlyCost),
        currency: s.currency,
      };
    })
    .filter((r) => r.daysUntil >= 0 && r.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return {
    currency,
    monthlySpend,
    annualSpend: monthlySpend * 12,
    activeCount: active.length,
    totalCount: subs.length,
    upcomingCount: renewals.length,
    overBudgetCount,
    departments,
    categories,
    renewals,
  };
}

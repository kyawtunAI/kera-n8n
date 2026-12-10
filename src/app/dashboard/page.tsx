import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getDashboardData, type DeptUsage } from "@/lib/dashboard";
import { formatMoney } from "@/lib/money";

const STATUS_COLOR: Record<DeptUsage["status"], string> = {
  ok: "var(--ok)",
  warning: "var(--warn)",
  over: "var(--crit)",
};

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const d = await getDashboardData(session.userId);

  const stats = [
    { label: "Monthly spend", value: formatMoney(d.monthlySpend, d.currency), hint: `${formatMoney(d.annualSpend, d.currency)} / year` },
    { label: "Active subscriptions", value: String(d.activeCount), hint: `${d.totalCount} total tracked` },
    { label: "Upcoming renewals", value: String(d.upcomingCount), hint: "in the next 30 days" },
    { label: "Over-budget departments", value: String(d.overBudgetCount), hint: "≥ 100% of budget" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Your subscription &amp; spend overview.</p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <div className="text-sm text-muted">{s.label}</div>
            <div className="mt-2 text-3xl font-bold tabular-nums">{s.value}</div>
            <div className="mt-1 text-xs text-muted">{s.hint}</div>
          </div>
        ))}
      </section>

      {d.totalCount === 0 && (
        <div className="card border-dashed p-8 text-center text-sm text-muted">
          No data yet. Add a{" "}
          <Link href="/dashboard/departments" className="text-accent hover:underline">department budget</Link>{" "}
          and some{" "}
          <Link href="/dashboard/subscriptions" className="text-accent hover:underline">subscriptions</Link>{" "}
          to bring this dashboard to life.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Department budgets */}
        <section className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Department budgets</h2>
            <Link href="/dashboard/departments" className="text-xs text-accent hover:underline">Manage</Link>
          </div>
          {d.departments.length === 0 ? (
            <p className="text-sm text-muted">No departments yet.</p>
          ) : (
            <div className="space-y-4">
              {d.departments.map((dept) => (
                <div key={dept.name}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium">{dept.name}</span>
                    <span className="tabular-nums text-muted">
                      {formatMoney(dept.spent, dept.currency)} / {formatMoney(dept.budget, dept.currency)}
                      <span className="ml-2" style={{ color: STATUS_COLOR[dept.status] }}>
                        {Math.round(dept.pct)}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(dept.pct, 100)}%`, backgroundColor: STATUS_COLOR[dept.status] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Spend by category */}
        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Spend by category</h2>
          {d.categories.length === 0 ? (
            <p className="text-sm text-muted">No active subscriptions yet.</p>
          ) : (
            <div className="space-y-3">
              {d.categories.map((c) => {
                const pct = d.monthlySpend > 0 ? (c.amount / d.monthlySpend) * 100 : 0;
                return (
                  <div key={c.name}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{c.name}</span>
                      <span className="tabular-nums text-muted">{formatMoney(c.amount, d.currency)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: "var(--accent)" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Upcoming renewals */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-semibold">Upcoming renewals (30 days)</h2>
          <Link href="/dashboard/subscriptions" className="text-xs text-accent hover:underline">All subscriptions</Link>
        </div>
        {d.renewals.length === 0 ? (
          <p className="p-6 text-sm text-muted">No renewals in the next 30 days.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-6 py-3">Service</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Renewal date</th>
                  <th className="px-6 py-3 text-right">In</th>
                  <th className="px-6 py-3 text-right">Monthly</th>
                </tr>
              </thead>
              <tbody>
                {d.renewals.map((r) => (
                  <tr key={r.id} className="border-b border-border/60 last:border-0">
                    <td className="px-6 py-3 font-medium">{r.serviceName}</td>
                    <td className="px-6 py-3 text-muted">{r.department || "—"}</td>
                    <td className="px-6 py-3 text-muted">{r.renewalDate}</td>
                    <td className="px-6 py-3 text-right tabular-nums">
                      <span style={{ color: r.daysUntil <= 7 ? "var(--warn)" : undefined }}>
                        {r.daysUntil}d
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums">{formatMoney(r.monthlyCost, r.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

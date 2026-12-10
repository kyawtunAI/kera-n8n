"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SubDTO, DeptDTO } from "@/lib/serialize";
import { formatMoney, CYCLE_LABEL, type Cycle } from "@/lib/money";

type FormState = {
  serviceName: string;
  provider: string;
  category: string;
  department: string;
  owner: string;
  plan: string;
  billingCycle: Cycle;
  amount: string;
  currency: string;
  renewalDate: string;
  startDate: string;
  autoRenew: boolean;
  status: "active" | "paused" | "cancelled";
  notes: string;
};

const EMPTY: FormState = {
  serviceName: "",
  provider: "",
  category: "SaaS",
  department: "",
  owner: "",
  plan: "",
  billingCycle: "monthly",
  amount: "",
  currency: "USD",
  renewalDate: "",
  startDate: "",
  autoRenew: true,
  status: "active",
  notes: "",
};

const CATEGORIES = ["SaaS", "Cloud", "AI API", "Other"];

const STATUS_STYLE: Record<string, string> = {
  active: "text-ok border-ok/40 bg-ok/10",
  paused: "text-warn border-warn/40 bg-warn/10",
  cancelled: "text-muted border-border bg-surface-2",
};

export default function SubscriptionsManager({
  subscriptions,
  departments,
}: {
  subscriptions: SubDTO[];
  departments: DeptDTO[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function startAdd() {
    setEditingId(null);
    setForm(EMPTY);
    setError(null);
    setOpen(true);
  }

  function startEdit(s: SubDTO) {
    setEditingId(s.id);
    setForm({
      serviceName: s.serviceName,
      provider: s.provider,
      category: s.category,
      department: s.department,
      owner: s.owner,
      plan: s.plan,
      billingCycle: s.billingCycle,
      amount: String(s.amount),
      currency: s.currency,
      renewalDate: s.renewalDate,
      startDate: s.startDate,
      autoRenew: s.autoRenew,
      status: s.status,
      notes: s.notes,
    });
    setError(null);
    setOpen(true);
  }

  function cancel() {
    setOpen(false);
    setEditingId(null);
    setForm(EMPTY);
    setError(null);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(
      editingId ? `/api/subscriptions/${editingId}` : "/api/subscriptions",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      }
    );
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Could not save subscription");
      setLoading(false);
      return;
    }
    setLoading(false);
    cancel();
    router.refresh();
  }

  async function remove(s: SubDTO) {
    if (!confirm(`Delete "${s.serviceName}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/subscriptions/${s.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Subscriptions</h1>
          <p className="mt-1 text-sm text-muted">
            {subscriptions.length} total · add your SaaS, cloud and AI-API spend.
          </p>
        </div>
        {!open && (
          <button className="btn btn-primary" onClick={startAdd}>
            + Add subscription
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="card space-y-4 p-6">
          <div className="text-sm font-semibold">
            {editingId ? "Edit subscription" : "New subscription"}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Service name *">
              <input className="input" required value={form.serviceName}
                onChange={(e) => set("serviceName", e.target.value)} placeholder="GitHub" />
            </Field>
            <Field label="Provider">
              <input className="input" value={form.provider}
                onChange={(e) => set("provider", e.target.value)} placeholder="GitHub Inc." />
            </Field>
            <Field label="Category">
              <select className="input" value={form.category}
                onChange={(e) => set("category", e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Department">
              <select className="input" value={form.department}
                onChange={(e) => set("department", e.target.value)}>
                <option value="">— None —</option>
                {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Owner">
              <input className="input" value={form.owner}
                onChange={(e) => set("owner", e.target.value)} placeholder="Jane" />
            </Field>
            <Field label="Plan">
              <input className="input" value={form.plan}
                onChange={(e) => set("plan", e.target.value)} placeholder="Team" />
            </Field>
            <Field label="Billing cycle">
              <select className="input" value={form.billingCycle}
                onChange={(e) => set("billingCycle", e.target.value as Cycle)}>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annual">Annual</option>
              </select>
            </Field>
            <Field label={`Amount per ${form.billingCycle === "annual" ? "year" : form.billingCycle === "quarterly" ? "quarter" : "month"} *`}>
              <input className="input" type="number" min="0" step="0.01" required value={form.amount}
                onChange={(e) => set("amount", e.target.value)} placeholder="44.00" />
            </Field>
            <Field label="Currency">
              <input className="input" value={form.currency}
                onChange={(e) => set("currency", e.target.value.toUpperCase())} placeholder="USD" />
            </Field>
            <Field label="Renewal date">
              <input className="input" type="date" value={form.renewalDate}
                onChange={(e) => set("renewalDate", e.target.value)} />
            </Field>
            <Field label="Start date">
              <input className="input" type="date" value={form.startDate}
                onChange={(e) => set("startDate", e.target.value)} />
            </Field>
            <Field label="Status">
              <select className="input" value={form.status}
                onChange={(e) => set("status", e.target.value as FormState["status"])}>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={form.autoRenew}
              onChange={(e) => set("autoRenew", e.target.checked)} />
            Auto-renews
          </label>

          <Field label="Notes">
            <textarea className="input" rows={2} value={form.notes}
              onChange={(e) => set("notes", e.target.value)} />
          </Field>

          {error && (
            <p className="rounded-lg border border-crit/40 bg-crit/10 px-3 py-2 text-sm text-crit">{error}</p>
          )}

          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving…" : editingId ? "Save changes" : "Add subscription"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={cancel}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        {subscriptions.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            No subscriptions yet. Click <strong>Add subscription</strong> to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Cycle</th>
                  <th className="px-4 py-3 text-right">Monthly</th>
                  <th className="px-4 py-3">Renewal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((s) => (
                  <tr key={s.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3">
                      <div className="font-medium">{s.serviceName}</div>
                      {s.provider && <div className="text-xs text-muted">{s.provider}</div>}
                    </td>
                    <td className="px-4 py-3 text-muted">{s.category}</td>
                    <td className="px-4 py-3 text-muted">{s.department || "—"}</td>
                    <td className="px-4 py-3 text-muted">{CYCLE_LABEL[s.billingCycle]}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(s.monthlyCost, s.currency)}</td>
                    <td className="px-4 py-3 text-muted">{s.renewalDate || "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2 py-0.5 text-xs capitalize ${STATUS_STYLE[s.status]}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button className="text-accent hover:underline" onClick={() => startEdit(s)}>Edit</button>
                      <button className="ml-3 text-crit hover:underline" onClick={() => remove(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

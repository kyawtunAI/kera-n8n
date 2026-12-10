"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DeptDTO } from "@/lib/serialize";
import { formatMoney } from "@/lib/money";

type FormState = { name: string; monthlyBudget: string; currency: string };
const EMPTY: FormState = { name: "", monthlyBudget: "", currency: "USD" };

export default function DepartmentsManager({ departments }: { departments: DeptDTO[] }) {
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
  function startEdit(d: DeptDTO) {
    setEditingId(d.id);
    setForm({ name: d.name, monthlyBudget: String(d.monthlyBudget), currency: d.currency });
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
      editingId ? `/api/departments/${editingId}` : "/api/departments",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, monthlyBudget: Number(form.monthlyBudget) }),
      }
    );
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Could not save department");
      setLoading(false);
      return;
    }
    setLoading(false);
    cancel();
    router.refresh();
  }

  async function remove(d: DeptDTO) {
    if (!confirm(`Delete department "${d.name}"? Subscriptions keep their label but lose budget tracking.`)) return;
    const res = await fetch(`/api/departments/${d.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Departments</h1>
          <p className="mt-1 text-sm text-muted">
            Set a monthly budget per department to track spend against it.
          </p>
        </div>
        {!open && (
          <button className="btn btn-primary" onClick={startAdd}>+ Add department</button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="card space-y-4 p-6">
          <div className="text-sm font-semibold">
            {editingId ? "Edit department" : "New department"}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Name *</label>
              <input className="input" required value={form.name}
                onChange={(e) => set("name", e.target.value)} placeholder="Engineering" />
            </div>
            <div>
              <label className="label">Monthly budget *</label>
              <input className="input" type="number" min="0" step="0.01" required value={form.monthlyBudget}
                onChange={(e) => set("monthlyBudget", e.target.value)} placeholder="300" />
            </div>
            <div>
              <label className="label">Currency</label>
              <input className="input" value={form.currency}
                onChange={(e) => set("currency", e.target.value.toUpperCase())} placeholder="USD" />
            </div>
          </div>
          {error && (
            <p className="rounded-lg border border-crit/40 bg-crit/10 px-3 py-2 text-sm text-crit">{error}</p>
          )}
          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving…" : editingId ? "Save changes" : "Add department"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={cancel}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        {departments.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            No departments yet. Add one to track budgets on the dashboard.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Monthly budget</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(d.monthlyBudget, d.currency)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button className="text-accent hover:underline" onClick={() => startEdit(d)}>Edit</button>
                      <button className="ml-3 text-crit hover:underline" onClick={() => remove(d)}>Delete</button>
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

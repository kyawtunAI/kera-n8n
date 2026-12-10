import type { Subscription, Department } from "@prisma/client";
import { fromMonthly, type Cycle } from "./money";

export type SubDTO = {
  id: string;
  serviceName: string;
  provider: string;
  category: string;
  department: string;
  owner: string;
  plan: string;
  billingCycle: Cycle;
  monthlyCost: number;
  amount: number; // per-cycle amount, reconstructed for editing
  currency: string;
  renewalDate: string; // "yyyy-mm-dd" or ""
  startDate: string;
  autoRenew: boolean;
  status: "active" | "paused" | "cancelled";
  notes: string;
};

export function toSubDTO(s: Subscription): SubDTO {
  const monthlyCost = Number(s.monthlyCost);
  const cycle = s.billingCycle as Cycle;
  return {
    id: s.id,
    serviceName: s.serviceName,
    provider: s.provider ?? "",
    category: s.category,
    department: s.department ?? "",
    owner: s.owner ?? "",
    plan: s.plan ?? "",
    billingCycle: cycle,
    monthlyCost,
    amount: Number(fromMonthly(monthlyCost, cycle).toFixed(2)),
    currency: s.currency,
    renewalDate: s.renewalDate ? s.renewalDate.toISOString().slice(0, 10) : "",
    startDate: s.startDate ? s.startDate.toISOString().slice(0, 10) : "",
    autoRenew: s.autoRenew,
    status: s.status,
    notes: s.notes ?? "",
  };
}

export type DeptDTO = {
  id: string;
  name: string;
  monthlyBudget: number;
  currency: string;
};

export function toDeptDTO(d: Department): DeptDTO {
  return {
    id: d.id,
    name: d.name,
    monthlyBudget: Number(d.monthlyBudget),
    currency: d.currency,
  };
}

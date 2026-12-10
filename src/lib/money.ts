export type Cycle = "monthly" | "quarterly" | "annual";

export const CYCLE_MONTHS: Record<Cycle, number> = {
  monthly: 1,
  quarterly: 3,
  annual: 12,
};

export const CYCLE_LABEL: Record<Cycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

/** Normalise a per-cycle amount to a per-month figure. */
export function toMonthly(amount: number, cycle: Cycle): number {
  return amount / CYCLE_MONTHS[cycle];
}

/** Reconstruct the per-cycle amount from a stored monthly figure. */
export function fromMonthly(monthly: number, cycle: Cycle): number {
  return monthly * CYCLE_MONTHS[cycle];
}

export function formatMoney(n: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

import { z } from "zod";

// ---- Auth ----
export const signupSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// ---- Subscriptions ----
export const cycleEnum = z.enum(["monthly", "quarterly", "annual"]);
export const statusEnum = z.enum(["active", "paused", "cancelled"]);

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

export const subscriptionSchema = z.object({
  serviceName: z.string().trim().min(1, "Service name is required").max(120),
  provider: optionalText(120),
  category: z.string().trim().min(1).max(40).default("SaaS"),
  department: optionalText(80),
  owner: optionalText(80),
  plan: optionalText(80),
  billingCycle: cycleEnum.default("monthly"),
  amount: z.coerce.number().positive("Amount must be greater than 0").max(100_000_000),
  currency: z.string().trim().min(1).max(8).default("USD"),
  renewalDate: optionalText(10),
  startDate: optionalText(10),
  autoRenew: z.boolean().default(true),
  status: statusEnum.default("active"),
  notes: optionalText(500),
});

export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

// ---- Departments ----
export const departmentSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  monthlyBudget: z.coerce.number().nonnegative("Budget cannot be negative").max(100_000_000),
  currency: z.string().trim().min(1).max(8).default("USD"),
});

export type DepartmentInput = z.infer<typeof departmentSchema>;

// ---- Settings ----
export const settingsSchema = z.object({
  telegramBotToken: z.string().trim().max(200).optional(),
  clearTelegramToken: z.boolean().optional(),
  telegramChatId: z.string().trim().max(64).optional(),
  telegramAlertsEnabled: z.boolean().optional(),
  alertEmail: z.union([z.string().email(), z.literal("")]).optional(),
  emailAlertsEnabled: z.boolean().optional(),
  currency: z.string().trim().min(1).max(8).optional(),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

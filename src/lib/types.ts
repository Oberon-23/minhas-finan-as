import type { Kind } from "./categories";

export type Profile = { id: string; name: string; household_id: string };

export type Transaction = {
  id: string;
  kind: Kind;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  paid_by: string | null;
  emoji?: string | null;
};

export type Bill = {
  id: string;
  name: string;
  amount: number;
  due_day: number;
  cadence: "monthly" | "annual";
  annual_month: number | null;
  category: string;
  active: boolean;
  emoji?: string | null;
};

export type Budget = { category: string; monthly_limit: number };

export type GoalView = {
  id: string;
  name: string;
  emoji: string;
  target: number;
  monthly_plan: number;
  saved: number;
  thisMonth: number;
  byPerson: Record<string, number>;
};

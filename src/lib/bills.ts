import type { Bill } from "./types";

export const billApplies = (b: Bill, month: string) =>
  b.active && (b.cadence === "monthly" || b.annual_month === Number(month.slice(5, 7)));

export const validMonth = (m: string | undefined, fallback: string) => (m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : fallback);

import { getContext } from "@/lib/data";
import { billApplies, validMonth } from "@/lib/bills";
import { chartWindow, monthKey, monthRange, shiftMonth, todayISO } from "@/lib/format";
import MonthNav from "@/components/MonthNav";
import DashboardClient from "@/components/DashboardClient";
import type { Bill, Transaction } from "@/lib/types";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const month = validMonth((await searchParams).m, monthKey());
  const { sb, members } = await getContext();
  const win = chartWindow(month, monthKey());
  const from = `${shiftMonth(win.start, -1)}-01`;
  const { to } = monthRange(win.end);

  const [{ data: txs }, { data: billsData }, { data: pays }, { data: budgetsData }, { data: fx }] = await Promise.all([
    sb.from("transactions").select("id,kind,amount,category,description,date,paid_by,emoji").gte("date", from).lte("date", to).limit(5000),
    sb.from("bills").select("*").eq("active", true),
    sb.from("bill_payments").select("bill_id").eq("month", month),
    sb.from("budgets").select("category,monthly_limit"),
    sb.from("fixed_income").select("kind,amount"),
  ]);

  const list = ((txs ?? []) as Transaction[]).map((t) => ({ ...t, amount: Number(t.amount) }));
  const paid = new Set((pays ?? []).map((p) => p.bill_id));
  const today = todayISO();
  const pending = ((billsData ?? []) as Bill[])
    .filter((b) => billApplies(b, month) && !paid.has(b.id))
    .sort((a, b) => a.due_day - b.due_day)
    .map((b) => ({
      id: b.id,
      name: b.name,
      emoji: b.emoji ?? null,
      due_day: b.due_day,
      amount: Number(b.amount),
      overdue: `${month}-${String(b.due_day).padStart(2, "0")}` < today,
    }));
  const fixedOf = (k: string) => Number((fx ?? []).find((r: { kind: string }) => r.kind === k)?.amount ?? 0);
  const budgets = (budgetsData ?? []).filter((b) => Number(b.monthly_limit) > 0).map((b) => ({ category: b.category as string, monthly_limit: Number(b.monthly_limit) }));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <MonthNav month={month} base="/" />
      <DashboardClient month={month} windowStart={win.start} members={members} txs={list} pending={pending} budgets={budgets} salary={fixedOf("salary")} benefit={fixedOf("benefit")} />
    </div>
  );
}

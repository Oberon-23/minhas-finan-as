import { getContext, readFixed } from "@/lib/data";
import { billApplies, validMonth } from "@/lib/bills";
import { monthKey, monthRange, todayISO } from "@/lib/format";
import MonthNav from "@/components/MonthNav";
import CalendarClient, { type CalBill, type CalDeposit, type CalTx } from "@/components/CalendarClient";
import type { Bill } from "@/lib/types";

export default async function Calendario({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const month = validMonth((await searchParams).m, monthKey());
  const { sb, members, me } = await getContext();
  const { from, to } = monthRange(month);
  const last = Number(to.slice(8));

  const [{ data: txs }, { data: billsData }, { data: pays }, { data: deps }, { data: goals }] = await Promise.all([
    sb.from("transactions").select("id,kind,amount,category,description,date,paid_by,emoji").gte("date", from).lte("date", to).order("created_at"),
    sb.from("bills").select("*").eq("active", true),
    sb.from("bill_payments").select("bill_id").eq("month", month),
    sb.from("goal_deposits").select("goal_id,amount,date,paid_by").gte("date", from).lte("date", to),
    sb.from("goals").select("id,name,emoji"),
  ]);

  const list: CalTx[] = (txs ?? []).map((t) => ({ id: t.id, kind: t.kind, amount: Number(t.amount), category: t.category, description: t.description ?? "", date: t.date, paid_by: t.paid_by ?? null, emoji: t.emoji ?? "" }));
  const paid = new Set((pays ?? []).map((p) => p.bill_id));
  const bills: CalBill[] = ((billsData ?? []) as Bill[])
    .filter((b) => billApplies(b, month))
    .map((b) => ({ id: b.id, name: b.name, emoji: b.emoji ?? null, amount: Number(b.amount), day: Math.min(b.due_day, last), paid: paid.has(b.id) }));
  const gname = new Map((goals ?? []).map((g) => [g.id, `${g.emoji ?? "🎯"} ${g.name}`]));
  const deposits: CalDeposit[] = (deps ?? []).map((d) => ({ date: d.date, amount: Number(d.amount), goal: gname.get(d.goal_id) ?? "Objetivo", paid_by: d.paid_by ?? null }));
  const fixed = await readFixed();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <MonthNav month={month} base="/calendario" />
      <CalendarClient month={month} today={todayISO()} txs={list} bills={bills} deposits={deposits} members={members} meId={me.id} fixed={fixed.salary + fixed.benefit} />
    </div>
  );
}

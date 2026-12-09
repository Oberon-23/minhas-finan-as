import { getContext } from "@/lib/data";
import { billApplies, validMonth } from "@/lib/bills";
import { monthKey } from "@/lib/format";
import MonthNav from "@/components/MonthNav";
import BillsClient from "@/components/BillsClient";
import type { Bill } from "@/lib/types";

export default async function Contas({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const month = validMonth((await searchParams).m, monthKey());
  const { sb, me, members } = await getContext();
  const [{ data: billsData }, { data: pays }] = await Promise.all([
    sb.from("bills").select("*").eq("active", true).order("due_day"),
    sb.from("bill_payments").select("bill_id").eq("month", month),
  ]);
  const paid = new Set((pays ?? []).map((p) => p.bill_id));
  const bills = ((billsData ?? []) as Bill[]).map((b) => ({ ...b, amount: Number(b.amount) }));
  const rows = bills.map((bill) => ({ bill, paid: paid.has(bill.id), applies: billApplies(bill, month) }));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <MonthNav month={month} base="/contas" />
      <BillsClient rows={rows} month={month} members={members} meId={me.id} empty={bills.length === 0} />
    </div>
  );
}

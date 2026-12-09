import Link from "next/link";
import { getContext } from "@/lib/data";
import { validMonth } from "@/lib/bills";
import { monthKey, monthRange } from "@/lib/format";
import MonthNav from "@/components/MonthNav";
import FixedIncome from "@/components/FixedIncome";
import TransactionList from "@/components/TransactionList";
import type { Transaction } from "@/lib/types";

export default async function Transacoes({ searchParams }: { searchParams: Promise<{ m?: string; k?: string }> }) {
  const sp = await searchParams;
  const month = validMonth(sp.m, monthKey());
  const kind = sp.k === "expense" || sp.k === "income" ? sp.k : "";
  const { sb, me, members } = await getContext();
  const { from, to } = monthRange(month);

  let q = sb.from("transactions").select("id,kind,amount,category,description,date,paid_by,emoji").gte("date", from).lte("date", to);
  if (kind) q = q.eq("kind", kind);
  const { data } = await q.order("date", { ascending: false }).order("created_at", { ascending: false });
  const { data: fx } = await sb.from("fixed_income").select("kind,amount");
  const fixed = (k: string) => Number((fx ?? []).find((r: { kind: string }) => r.kind === k)?.amount ?? 0);
  const items = ((data ?? []) as Transaction[]).map((t) => ({ ...t, amount: Number(t.amount) }));

  const chip = (k: string, label: string) => (
    <Link
      href={`/transacoes?m=${month}${k ? `&k=${k}` : ""}`}
      className="chip" data-on={kind === k}
    >
      {label}
    </Link>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <MonthNav month={month} base="/transacoes" />
      <FixedIncome salary={fixed("salary")} benefit={fixed("benefit")} />
      <div data-tour="filtros" className="flex flex-wrap gap-2">{chip("", "Todos")}{chip("expense", "Despesas")}{chip("income", "Receitas")}</div>
      <TransactionList items={items} members={members} meId={me.id} />
    </div>
  );
}

import Link from "next/link";
import { getContext } from "@/lib/data";
import { validMonth } from "@/lib/bills";
import { monthKey, monthRange } from "@/lib/format";
import MonthNav from "@/components/MonthNav";
import TransactionList from "@/components/TransactionList";
import type { Transaction } from "@/lib/types";

export default async function Transacoes({ searchParams }: { searchParams: Promise<{ m?: string; k?: string }> }) {
  const sp = await searchParams;
  const month = validMonth(sp.m, monthKey());
  const kind = sp.k === "expense" || sp.k === "income" ? sp.k : "";
  const { sb, me, members } = await getContext();
  const { from, to } = monthRange(month);

  let q = sb.from("transactions").select("id,kind,amount,category,description,date,paid_by").gte("date", from).lte("date", to);
  if (kind) q = q.eq("kind", kind);
  const { data } = await q.order("date", { ascending: false }).order("created_at", { ascending: false });
  const items = ((data ?? []) as Transaction[]).map((t) => ({ ...t, amount: Number(t.amount) }));

  const chip = (k: string, label: string) => (
    <Link
      href={`/transacoes?m=${month}${k ? `&k=${k}` : ""}`}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold ${kind === k ? "bg-brand text-white" : "bg-white text-violet-900/60 ring-1 ring-violet-100"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="grid gap-3">
      <MonthNav month={month} base="/transacoes" />
      <div className="flex gap-2">{chip("", "Todos")}{chip("expense", "Despesas")}{chip("income", "Receitas")}</div>
      <TransactionList items={items} members={members} meId={me.id} />
    </div>
  );
}

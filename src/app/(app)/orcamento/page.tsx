import { getContext } from "@/lib/data";
import { validMonth } from "@/lib/bills";
import { monthKey, monthRange } from "@/lib/format";
import { EXPENSE_CATEGORIES } from "@/lib/categories";
import MonthNav from "@/components/MonthNav";
import BudgetEditor from "@/components/BudgetEditor";

export default async function Orcamento({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const month = validMonth((await searchParams).m, monthKey());
  const { sb } = await getContext();
  const { from, to } = monthRange(month);
  const [{ data: txs }, { data: budgets }, { data: cats }] = await Promise.all([
    sb.from("transactions").select("category,amount").eq("kind", "expense").gte("date", from).lte("date", to),
    sb.from("budgets").select("category,monthly_limit"),
    sb.from("categories").select("name").order("created_at"),
  ]);
  const all = [...EXPENSE_CATEGORIES.filter((c) => c !== "Outros"), ...(cats ?? []).map((c) => c.name as string), "Outros"];
  const spent = new Map<string, number>();
  (txs ?? []).forEach((t) => spent.set(t.category, (spent.get(t.category) ?? 0) + Number(t.amount)));
  const hidden = new Set((budgets ?? []).filter((b) => Number(b.monthly_limit) <= 0).map((b) => b.category as string));
  const limits = new Map((budgets ?? []).filter((b) => Number(b.monthly_limit) > 0).map((b) => [b.category, Number(b.monthly_limit)]));

  const items = all.filter((c) => !hidden.has(c)).map((category) => ({ category, spent: spent.get(category) ?? 0, limit: limits.get(category) ?? null }))
    .sort((a, b) => Number(!!b.limit) - Number(!!a.limit) || b.spent - a.spent);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <MonthNav month={month} base="/orcamento" />
      <p className="px-1 text-sm text-mute">Defina um limite por categoria, organizadas por tópico. O Resumo avisa quando passar de 80%.</p>
      <BudgetEditor key={month} items={items} hidden={[...hidden]} />
    </div>
  );
}

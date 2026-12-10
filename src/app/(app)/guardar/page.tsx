import { getContext } from "@/lib/data";
import { monthKey, shiftMonth } from "@/lib/format";
import GoalsClient from "@/components/GoalsClient";
import type { GoalView } from "@/lib/types";

export default async function Guardar() {
  const { sb, me, members } = await getContext();
  const [{ data: goals }, { data: deps }] = await Promise.all([
    sb.from("goals").select("*").order("created_at"),
    sb.from("goal_deposits").select("goal_id,amount,date,paid_by"),
  ]);
  const month = monthKey();
  const from = `${shiftMonth(month, -2)}-01`;
  const { data: txs } = await sb.from("transactions").select("kind,amount,date").gte("date", from);
  const net = new Map<string, number>();
  (txs ?? []).forEach((t) => { const k = String(t.date).slice(0, 7); net.set(k, (net.get(k) ?? 0) + (t.kind === "income" ? 1 : -1) * Number(t.amount)); });
  const { data: fx } = await sb.from("fixed_income").select("amount");
  const fixedTotal = (fx ?? []).reduce((a: number, r: { amount: number | string }) => a + Number(r.amount), 0);
  net.forEach((v, k) => net.set(k, v + fixedTotal));
  const leftover = net.size ? [...net.values()].reduce((a, b) => a + b, 0) / net.size : 0;
  const views: GoalView[] = (goals ?? []).map((g) => {
    const mine = (deps ?? []).filter((d) => d.goal_id === g.id);
    const byPerson: Record<string, number> = {};
    mine.forEach((d) => { if (d.paid_by) byPerson[d.paid_by] = (byPerson[d.paid_by] ?? 0) + Number(d.amount); });
    return {
      id: g.id,
      name: g.name,
      emoji: g.emoji,
      target: Number(g.target),
      monthly_plan: Number(g.monthly_plan),
      saved: mine.reduce((s, d) => s + Number(d.amount), 0),
      thisMonth: mine.filter((d) => String(d.date).startsWith(month)).reduce((s, d) => s + Number(d.amount), 0),
      byPerson,
    };
  });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div>
        <h1 className="font-display text-[clamp(1.75rem,9vw,2.25rem)] font-extrabold leading-none md:text-5xl">Guardar</h1>
        <p className="mt-2 text-mute">O dinheiro que vocês separam para os objetivos da casa.</p>
      </div>
      <GoalsClient leftover={Math.round(leftover)} goals={views} members={members} meId={me.id} />
    </div>
  );
}

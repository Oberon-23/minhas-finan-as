import { getContext } from "@/lib/data";
import { monthKey } from "@/lib/format";
import GoalsClient from "@/components/GoalsClient";
import type { GoalView } from "@/lib/types";

export default async function Guardar() {
  const { sb, me, members } = await getContext();
  const [{ data: goals }, { data: deps }] = await Promise.all([
    sb.from("goals").select("*").order("created_at"),
    sb.from("goal_deposits").select("goal_id,amount,date,paid_by"),
  ]);
  const month = monthKey();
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
    <div className="grid gap-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold leading-none md:text-5xl">Guardar</h1>
        <p className="mt-2 text-mute">O dinheiro que vocês separam para os objetivos da casa.</p>
      </div>
      <GoalsClient goals={views} members={members} meId={me.id} />
    </div>
  );
}

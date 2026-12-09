"use client";
import { useState, useTransition } from "react";
import { addDeposit, deleteGoal, saveGoal } from "@/app/actions";
import { Dot, personColor } from "./Person";
import { IconPlus } from "./Icons";
import { brl, todayISO } from "@/lib/format";
import { parseAmount } from "@/lib/parse";
import type { GoalView, Profile } from "@/lib/types";

const EMOJIS = ["🛟", "✈️", "🛋️", "🏠", "🚗", "🎓", "💍", "🎁", "🏖️", "💻", "👶", "🎯"];
type Member = Pick<Profile, "id" | "name">;

function forecast(g: GoalView) {
  const left = g.target - g.saved;
  if (left <= 0) return "Meta batida 🎉";
  if (g.monthly_plan <= 0) return `Faltam ${brl(left)}`;
  const n = Math.ceil(left / g.monthly_plan);
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  const when = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(d).replace(".", "");
  return `Faltam ${brl(left)} · no ritmo de ${brl(g.monthly_plan)}/mês, ${when}`;
}

export default function GoalsClient({ goals, members, meId }: { goals: GoalView[]; members: Member[]; meId: string }) {
  const [dep, setDep] = useState<{ goal: GoalView; mode: "in" | "out" } | null>(null);
  const [edit, setEdit] = useState<Partial<GoalView> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { setMsg(null); after(); } else setMsg(r.error ?? "Algo deu errado.");
    });

  const saved = goals.reduce((s, g) => s + g.saved, 0);
  const target = goals.reduce((s, g) => s + g.target, 0);
  const planned = goals.reduce((s, g) => s + g.monthly_plan, 0);
  const month = goals.reduce((s, g) => s + g.thisMonth, 0);
  const by = (id: string) => goals.reduce((s, g) => s + (g.byPerson[id] ?? 0), 0);
  const pct = target ? Math.min(100, (saved / target) * 100) : 0;
  const monthPct = planned ? Math.min(100, (month / planned) * 100) : 0;
  const totalBy = members.reduce((s, m) => s + Math.max(by(m.id), 0), 0);

  return (
    <div className="grid gap-5">
      <section className="rise overflow-hidden rounded-3xl bg-[#14161c] p-6 text-white md:p-8">
        <p className="text-sm text-white/60">Guardado juntos</p>
        <p className="display mt-1 text-[3.4rem] font-extrabold leading-none text-lime md:text-7xl">{brl(saved)}</p>
        <p className="mt-3 text-sm text-white/60">{pct.toFixed(0)}% de {brl(target)} em {goals.length} {goals.length === 1 ? "objetivo" : "objetivos"}</p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-lime transition-all duration-500" style={{ width: `${pct}%` }} /></div>

        <div className="mt-6 grid gap-6 border-t border-white/10 pt-5 md:grid-cols-2">
          <div>
            <p className="text-sm text-white/60">Neste mês</p>
            <p className="display text-2xl font-bold">{brl(month)} <span className="text-base font-medium text-white/50">de {brl(planned)}</span></p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${monthPct}%` }} /></div>
          </div>
          {members.length === 2 && totalBy > 0 && (
            <div>
              <p className="mb-2 text-sm text-white/60">Quanto cada um guardou</p>
              <div className="flex h-3 gap-1">
                {members.map((m) => <div key={m.id} className="rounded-full" style={{ width: `${(Math.max(by(m.id), 0) / totalBy) * 100}%`, background: personColor(m.name), minWidth: by(m.id) > 0 ? 8 : 0 }} />)}
              </div>
              <div className="mt-2 flex justify-between">
                {members.map((m, i) => <p key={m.id} className={`text-sm ${i ? "text-right" : ""}`}><span className="text-white/60">{m.name} </span><b>{brl(by(m.id))}</b></p>)}
              </div>
            </div>
          )}
        </div>
      </section>

      <ul className="grid gap-4 md:grid-cols-2">
        {goals.map((g) => {
          const p = g.target ? Math.min(100, (g.saved / g.target) * 100) : 0;
          const done = g.saved >= g.target;
          return (
            <li key={g.id} className="card flex flex-col gap-4 p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-wash text-2xl" aria-hidden>{g.emoji}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-xl font-bold leading-tight">{g.name}</h2>
                  <p className="text-sm text-mute">{forecast(g)}</p>
                </div>
                <button className="rounded-full px-2.5 py-1 text-sm font-semibold text-cobalt hover:bg-wash" onClick={() => setEdit(g)}>Editar</button>
              </div>
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="display text-2xl font-extrabold">{brl(g.saved)}</span>
                  <span className="text-sm text-mute">{p.toFixed(0)}% de {brl(g.target)}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full transition-all duration-500 ${done ? "bg-pos" : "bg-cobalt"}`} style={{ width: `${p}%` }} /></div>
                {members.length === 2 && g.saved > 0 && (
                  <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-mute">
                    {members.map((m) => <span key={m.id} className="flex items-center gap-1.5"><Dot name={m.name} />{m.name} {brl(g.byPerson[m.id] ?? 0)}</span>)}
                  </p>
                )}
              </div>
              <div className="mt-auto flex gap-2">
                <button className="btn flex-1" onClick={() => { setMsg(null); setDep({ goal: g, mode: "in" }); }}>Guardar</button>
                <button className="rounded-xl border border-line px-4 py-2.5 font-semibold transition hover:bg-wash" onClick={() => { setMsg(null); setDep({ goal: g, mode: "out" }); }}>Retirar</button>
              </div>
            </li>
          );
        })}
        <li>
          <button onClick={() => { setMsg(null); setEdit({ emoji: "🎯", target: 0, monthly_plan: 0 }); }} className="flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line p-5 font-semibold text-mute transition hover:bg-wash hover:text-ink">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-wash"><IconPlus /></span>
            Novo objetivo
          </button>
        </li>
      </ul>

      {dep && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setDep(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            className="sheet"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const v = parseAmount(String(f.get("amount") ?? ""));
              if (!v) return setMsg("Informe um valor maior que zero.");
              run(() => addDeposit(dep.goal.id, dep.mode === "in" ? v : -v, String(f.get("who")), String(f.get("date"))), () => setDep(null));
            }}
          >
            <h2 className="mb-1 text-lg font-bold">{dep.mode === "in" ? "Guardar em" : "Retirar de"} {dep.goal.emoji} {dep.goal.name}</h2>
            <p className="mb-4 text-sm text-mute">Hoje tem {brl(dep.goal.saved)} guardados.</p>
            <div className="grid gap-3">
              <div><label className="label">Valor (R$)</label><input className="input text-2xl font-bold" name="amount" inputMode="decimal" placeholder="0,00" autoFocus defaultValue={dep.mode === "in" && dep.goal.monthly_plan ? String(dep.goal.monthly_plan / 2).replace(".", ",") : ""} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{dep.mode === "in" ? "Quem guardou" : "Quem retirou"}</label>
                  <select className="input" name="who" defaultValue={meId}>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                <div><label className="label">Data</label><input className="input" type="date" name="date" defaultValue={todayISO()} required /></div>
              </div>
            </div>
            {msg && <p className="mt-3 rounded-lg bg-wash p-2 text-sm text-neg">{msg}</p>}
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDep(null)}>Cancelar</button>
              <button className="btn flex-1" disabled={pending}>{dep.mode === "in" ? "Guardar" : "Retirar"}</button>
            </div>
          </form>
        </div>
      )}

      {edit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setEdit(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            className="sheet"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(
                () => saveGoal({ id: edit.id, name: String(f.get("name") ?? ""), emoji: String(f.get("emoji") ?? "🎯"), target: parseAmount(String(f.get("target") ?? "")) ?? 0, monthly_plan: parseAmount(String(f.get("plan") ?? "")) ?? 0 }),
                () => setEdit(null),
              );
            }}
          >
            <h2 className="mb-3 text-lg font-bold">{edit.id ? "Editar objetivo" : "Novo objetivo"}</h2>
            <div className="grid gap-3">
              <div><label className="label">Nome</label><input className="input" name="name" defaultValue={edit.name ?? ""} placeholder="Ex.: Viagem de férias" maxLength={60} required /></div>
              <fieldset>
                <legend className="label">Ícone</legend>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map((e) => (
                    <label key={e} className="cursor-pointer">
                      <input type="radio" name="emoji" value={e} defaultChecked={(edit.emoji ?? "🎯") === e} className="peer sr-only" />
                      <span className="grid h-11 w-11 place-items-center rounded-xl border border-line text-xl transition peer-checked:border-ink peer-checked:bg-wash peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cobalt">{e}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Meta (R$)</label><input className="input" name="target" inputMode="decimal" defaultValue={edit.target ? String(edit.target).replace(".", ",") : ""} placeholder="0,00" /></div>
                <div><label className="label">Guardar por mês (R$)</label><input className="input" name="plan" inputMode="decimal" defaultValue={edit.monthly_plan ? String(edit.monthly_plan).replace(".", ",") : ""} placeholder="0,00" /></div>
              </div>
            </div>
            {msg && <p className="mt-3 rounded-lg bg-wash p-2 text-sm text-neg">{msg}</p>}
            <div className="mt-4 flex gap-2">
              {edit.id && <button type="button" className="btn-ghost text-neg" disabled={pending} onClick={() => confirm("Excluir este objetivo e o histórico dele?") && run(() => deleteGoal(edit.id!), () => setEdit(null))}>Excluir</button>}
              <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>Cancelar</button>
              <button className="btn flex-1" disabled={pending}>Salvar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

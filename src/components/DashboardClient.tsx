"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bars, type MonthPoint } from "./Charts";
import { Dot, personColor } from "./Person";
import { brl, dayLabel, PALETTE, shiftMonth } from "@/lib/format";
import { emojiFor } from "@/lib/categories";
import type { Profile, Transaction } from "@/lib/types";

type BillRow = { id: string; name: string; due_day: number; amount: number; overdue: boolean };
type Alert = { category: string; spent: number; limit: number };

export default function DashboardClient({
  month,
  members,
  txs,
  pending,
  budgets,
}: {
  month: string;
  members: Pick<Profile, "id" | "name">[];
  txs: Transaction[]; // últimos 6 meses
  pending: BillRow[];
  budgets: { category: string; monthly_limit: number }[];
}) {
  const [person, setPerson] = useState<string>("all");
  const [cat, setCat] = useState<string | null>(null);

  const f = useMemo(() => (person === "all" ? txs : txs.filter((t) => t.paid_by === person)), [txs, person]);
  const cur = useMemo(() => f.filter((t) => t.date.startsWith(month)), [f, month]);

  const income = cur.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  const expense = cur.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);

  const prevMonth = shiftMonth(month, -1);
  const prevExpense = f.filter((t) => t.kind === "expense" && t.date.startsWith(prevMonth)).reduce((s, t) => s + t.amount, 0);
  const delta = prevExpense > 0 ? ((expense - prevExpense) / prevExpense) * 100 : null;

  const slices = useMemo(() => {
    const m = new Map<string, number>();
    cur.filter((t) => t.kind === "expense").forEach((t) => m.set(t.category, (m.get(t.category) ?? 0) + t.amount));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, value], i) => ({ label, value, color: PALETTE[i % PALETTE.length] }));
  }, [cur]);

  const series: MonthPoint[] = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5)).map((key) => {
        const mm = f.filter((t) => t.date.startsWith(key));
        return {
          key,
          income: mm.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0),
          expense: mm.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0),
        };
      }),
    [f, month],
  );

  const detail = useMemo(() => {
    const list = cur.filter((t) => t.kind === "expense" && (!cat || t.category === cat));
    return list.sort((a, b) => b.amount - a.amount).slice(0, cat ? 20 : 5);
  }, [cur, cat]);

  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "";
  const balance = income - expense;
  const spentBy = (id: string) => cur.filter((t) => t.kind === "expense" && t.paid_by === id).reduce((s, t) => s + t.amount, 0);

  const catSpent = new Map(slices.map((s) => [s.label, s.value]));
  const alerts: Alert[] = budgets
    .map((b) => ({ category: b.category, limit: b.monthly_limit, spent: catSpent.get(b.category) ?? 0 }))
    .filter((a) => a.spent >= a.limit * 0.8)
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);

  const chip = (id: string, label: string) => (
    <button key={id} data-on={person === id} className="chip" onClick={() => { setPerson(id); setCat(null); }}>
      {id !== "all" && <Dot name={label} size={9} />}
      {label}
    </button>
  );

  const [pa, pb] = members;
  const split = person === "all" && members.length === 2 && expense > 0;
  const diff = split ? spentBy(pa.id) - expense / 2 : 0;
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1));

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        {chip("all", "Casal")}
        {members.map((m) => chip(m.id, m.name))}
      </div>

      <section className="rise overflow-hidden rounded-3xl bg-[#14161c] p-6 text-white md:p-8">
        <p className="text-sm text-white/60">Sobrou em {monthName}</p>
        <p className={`display mt-1 text-[3.4rem] font-extrabold leading-none md:text-7xl ${balance < 0 ? "text-[#ff8fa3]" : "text-lime"}`}>{brl(balance)}</p>
        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <p><span className="text-white/60">Entrou </span><b className="text-base">{brl(income)}</b></p>
          <p>
            <span className="text-white/60">Saiu </span><b className="text-base">{brl(expense)}</b>
            {delta !== null && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${delta > 0 ? "bg-[#ff4f72]/20 text-[#ff9db0]" : "bg-lime/20 text-lime"}`}>
                {delta > 0 ? "+" : "−"}{Math.abs(Math.round(delta))}% sobre o mês anterior
              </span>
            )}
          </p>
        </div>

        {split && (
          <div className="mt-7 border-t border-white/10 pt-5">
            <p className="mb-3 text-sm text-white/60">Quem pagou o quê</p>
            <div className="flex h-4 gap-1" role="img" aria-label={`${pa.name} pagou ${brl(spentBy(pa.id))}, ${pb.name} pagou ${brl(spentBy(pb.id))}`}>
              {members.map((m) => (
                <div key={m.id} className="rounded-full transition-all duration-500" style={{ width: `${(spentBy(m.id) / expense) * 100}%`, background: personColor(m.name), minWidth: spentBy(m.id) > 0 ? 8 : 0 }} />
              ))}
            </div>
            <div className="mt-3 flex justify-between gap-4">
              {members.map((m, i) => (
                <div key={m.id} className={i ? "text-right" : ""}>
                  <p className="text-sm text-white/60">{m.name}</p>
                  <p className="display text-xl font-bold">{brl(spentBy(m.id))}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-2xl bg-white/[.07] px-4 py-3 text-sm">
              {Math.abs(diff) < 0.005 ? (
                "Estão empatados: ninguém precisa repassar."
              ) : (
                <>Para dividir meio a meio, <b>{diff > 0 ? pb.name : pa.name}</b> repassa <b className="text-lime">{brl(Math.abs(diff))}</b> para <b>{diff > 0 ? pa.name : pb.name}</b>.</>
              )}
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-5 md:grid-cols-[1.15fr_1fr]">
        <section className="card p-5">
          <h2 className="mb-4 text-xl font-bold">Para onde foi</h2>
          {slices.length === 0 ? (
            <p className="text-mute">Nenhum gasto neste mês. Toque em Lançar para adicionar.</p>
          ) : (
            <ul className="grid gap-1">
              {slices.map((s) => (
                <li key={s.label}>
                  <button
                    aria-pressed={cat === s.label}
                    onClick={() => setCat(cat === s.label ? null : s.label)}
                    className={`w-full rounded-xl px-2.5 py-2 text-left transition ${cat === s.label ? "bg-wash" : "hover:bg-wash"} ${cat && cat !== s.label ? "opacity-45" : ""}`}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="flex items-center gap-2 font-semibold"><span aria-hidden>{emojiFor(s.label)}</span>{s.label}</span>
                      <span><b>{brl(s.value)}</b> <span className="text-sm text-mute">{Math.round((s.value / expense) * 100)}%</span></span>
                    </span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${(s.value / slices[0].value) * 100}%`, background: s.color }} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid content-start gap-5">
          <section className="card p-5">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">Últimos 6 meses</h2>
              <span className="flex items-center gap-3 text-xs text-mute">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ink" />Gastos</span>
                <span className="flex items-center gap-1.5"><span className="h-[3px] w-3 rounded bg-pos" />Renda</span>
              </span>
            </div>
            <Bars data={series} current={month} />
          </section>

          <section className="card p-5">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">{cat ? `${emojiFor(cat)} ${cat}` : "Maiores gastos"}</h2>
              {cat && <button className="text-sm font-semibold text-cobalt" onClick={() => setCat(null)}>Ver todos</button>}
            </div>
            {detail.length === 0 ? (
              <p className="text-mute">Sem gastos para mostrar.</p>
            ) : (
              <ul className="divide-y divide-line">
                {detail.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{t.description || t.category}</span>
                      <span className="flex items-center gap-1.5 text-xs text-mute">
                        {name(t.paid_by) && <Dot name={name(t.paid_by)} />}
                        {dayLabel(t.date)}{name(t.paid_by) ? ` · ${name(t.paid_by)}` : ""}
                      </span>
                    </span>
                    <b className="display shrink-0 text-lg">{brl(t.amount)}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {(pending.length > 0 || alerts.length > 0) && (
        <div className="grid gap-5 md:grid-cols-2">
          {pending.length > 0 && (
            <section className="card p-5">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-xl font-bold">Contas a pagar</h2>
                <Link href={`/contas?m=${month}`} className="text-sm font-semibold text-cobalt">Ver todas</Link>
              </div>
              <ul className="divide-y divide-line">
                {pending.slice(0, 6).map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="flex items-center gap-3">
                      <span className={`grid h-9 w-9 place-items-center rounded-lg font-display text-sm font-bold ${b.overdue ? "bg-neg text-white" : "bg-wash"}`}>{b.due_day}</span>
                      <span className="font-semibold">{b.name}</span>
                    </span>
                    <span className="text-right text-sm">
                      {b.amount ? <b className="block">{brl(b.amount)}</b> : null}
                      <span className={b.overdue ? "font-semibold text-neg" : "text-mute"}>{b.overdue ? "atrasada" : `vence dia ${b.due_day}`}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {alerts.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 text-xl font-bold">Orçamento no limite</h2>
              <ul className="grid gap-3">
                {alerts.map((a) => (
                  <li key={a.category}>
                    <div className="mb-1.5 flex justify-between gap-3">
                      <span className="font-semibold">{emojiFor(a.category)} {a.category}</span>
                      <span className={`text-sm ${a.spent > a.limit ? "font-semibold text-neg" : "text-warn"}`}>{brl(a.spent)} de {brl(a.limit)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${a.spent > a.limit ? "bg-neg" : "bg-warn"}`} style={{ width: `${Math.min(100, (a.spent / a.limit) * 100)}%` }} /></div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

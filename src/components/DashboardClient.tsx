"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bars, Donut, type MonthPoint } from "./Charts";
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
    <button
      key={id}
      onClick={() => { setPerson(id); setCat(null); }}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold ${person === id ? "bg-brand text-white" : "bg-white text-violet-900/60 ring-1 ring-violet-100"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        {chip("all", "Casal")}
        {members.map((m) => chip(m.id, m.name))}
      </div>

      <section className="grid grid-cols-3 gap-3">
        <div className="card">
          <p className="text-xs text-violet-900/60">Renda</p>
          <p className="text-base font-bold text-emerald-700 md:text-xl">{brl(income)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-violet-900/60">Gastos</p>
          <p className="text-base font-bold text-rose-700 md:text-xl">{brl(expense)}</p>
          {delta !== null && (
            <p className={`text-xs ${delta > 0 ? "text-rose-700" : "text-emerald-700"}`}>
              {delta > 0 ? "▲" : "▼"} {Math.abs(Math.round(delta))}% vs mês anterior
            </p>
          )}
        </div>
        <div className="card">
          <p className="text-xs text-violet-900/60">Sobra</p>
          <p className={`text-base font-bold md:text-xl ${balance < 0 ? "text-red-600" : "text-violet-900"}`}>{brl(balance)}</p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-bold text-violet-900">Gastos por categoria</h2>
          {slices.length === 0 ? (
            <p className="text-sm text-violet-900/60">Nenhum gasto neste mês. Toque no + para lançar.</p>
          ) : (
            <>
              <Donut data={slices} selected={cat} onSelect={setCat} center={brl(cat ? catSpent.get(cat) ?? 0 : expense)} />
              <ul className="mt-3 grid gap-1">
                {slices.map((s) => (
                  <li key={s.label}>
                    <button
                      onClick={() => setCat(cat === s.label ? null : s.label)}
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-sm ${cat === s.label ? "bg-soft font-semibold" : ""}`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                        {emojiFor(s.label)} {s.label}
                      </span>
                      <span>{brl(s.value)} <span className="text-violet-900/50">({Math.round((s.value / expense) * 100)}%)</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <div className="grid content-start gap-4">
          <section className="card">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-bold text-violet-900">Últimos 6 meses</h2>
              <span className="flex gap-3 text-xs text-violet-900/60">
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Receitas</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-brand" />Gastos</span>
              </span>
            </div>
            <Bars data={series} current={month} />
          </section>

          <section className="card">
            <h2 className="mb-2 font-bold text-violet-900">{cat ? `${emojiFor(cat)} ${cat}` : "Maiores gastos"}</h2>
            {detail.length === 0 ? (
              <p className="text-sm text-violet-900/60">Sem gastos para mostrar.</p>
            ) : (
              <ul className="grid gap-1.5 text-sm">
                {detail.map((t) => (
                  <li key={t.id} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate">{t.description || t.category}<span className="text-xs text-violet-900/50"> · {dayLabel(t.date)}{name(t.paid_by) ? ` · ${name(t.paid_by)}` : ""}</span></span>
                    <b className="shrink-0 text-rose-700">{brl(t.amount)}</b>
                  </li>
                ))}
              </ul>
            )}
            {cat && <button className="btn-ghost mt-2 text-sm" onClick={() => setCat(null)}>Limpar filtro</button>}
          </section>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {person === "all" && members.length === 2 && expense > 0 && (
          <section className="card">
            <h2 className="mb-2 font-bold text-violet-900">Cada um</h2>
            {members.map((m) => (
              <div key={m.id} className="mb-2">
                <div className="mb-1 flex justify-between text-sm"><b>{m.name}</b><span>{brl(spentBy(m.id))}</span></div>
                <div className="h-2 rounded-full bg-violet-100"><div className="h-2 rounded-full bg-brand" style={{ width: `${(spentBy(m.id) / expense) * 100}%` }} /></div>
              </div>
            ))}
            {(() => {
              const [a, b] = members;
              const diff = spentBy(a.id) - expense / 2;
              return (
                <p className="text-xs text-violet-900/60">
                  Para dividir meio a meio, {diff > 0.005 ? `${b.name} repassa ${brl(diff)} para ${a.name}` : diff < -0.005 ? `${a.name} repassa ${brl(-diff)} para ${b.name}` : "ninguém precisa repassar"}.
                </p>
              );
            })()}
          </section>
        )}

        {pending.length > 0 && (
          <section className="card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold text-violet-900">Contas a pagar</h2>
              <Link href={`/contas?m=${month}`} className="text-sm font-semibold text-brand">Ver todas</Link>
            </div>
            <ul className="grid gap-1.5 text-sm">
              {pending.slice(0, 6).map((b) => (
                <li key={b.id} className="flex justify-between">
                  <span>{b.name}</span>
                  <span className={b.overdue ? "font-semibold text-red-600" : "text-violet-900/70"}>
                    dia {b.due_day}{b.amount ? ` · ${brl(b.amount)}` : ""}{b.overdue ? " · atrasada" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {alerts.length > 0 && (
          <section className="card">
            <h2 className="mb-2 font-bold text-violet-900">Atenção ao orçamento</h2>
            <ul className="grid gap-2 text-sm">
              {alerts.map((a) => (
                <li key={a.category}>
                  <div className="mb-1 flex justify-between">
                    <span>{emojiFor(a.category)} {a.category}</span>
                    <span className={a.spent > a.limit ? "font-semibold text-red-600" : "text-amber-700"}>{brl(a.spent)} de {brl(a.limit)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-violet-100"><div className={`h-2 rounded-full ${a.spent > a.limit ? "bg-red-500" : "bg-amber-500"}`} style={{ width: `${Math.min(100, (a.spent / a.limit) * 100)}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

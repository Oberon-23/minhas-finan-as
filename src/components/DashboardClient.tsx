"use client";
import { useMemo, useState } from "react";
import { Bars, Pie, type MonthPoint, type PieSlice } from "./Charts";
import PendingBills from "./PendingBills";
import { Dot, personColor } from "./Person";
import { brl, dayLabel, monthShort, PALETTE, shiftMonth } from "@/lib/format";
import { useCategories } from "./Categories";
import { TourLink } from "./Tour";
import Scroller from "./Scroller";
import type { Profile, Transaction } from "@/lib/types";

type BillRow = { id: string; name: string; emoji?: string | null; due_day: number; amount: number; overdue: boolean };
type Alert = { category: string; spent: number; limit: number };

export default function DashboardClient({
  month,
  windowStart,
  members,
  txs,
  pending,
  budgets,
}: {
  month: string;
  windowStart: string;
  members: Pick<Profile, "id" | "name">[];
  txs: Transaction[]; // últimos 6 meses
  pending: BillRow[];
  budgets: { category: string; monthly_limit: number }[];
}) {
  const { emojiFor } = useCategories();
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
      Array.from({ length: 6 }, (_, i) => shiftMonth(windowStart, i)).map((key) => {
        const mm = f.filter((t) => t.date.startsWith(key));
        return {
          key,
          income: mm.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0),
          expense: mm.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0),
        };
      }),
    [f, windowStart],
  );

  const active6 = series.filter((m) => m.expense > 0 || m.income > 0);
  const avgExpense = active6.length ? active6.reduce((t, m) => t + m.expense, 0) / active6.length : 0;
  const avgIncome = active6.length ? active6.reduce((t, m) => t + m.income, 0) / active6.length : 0;
  const maxMonth = active6.reduce<MonthPoint | null>((mx, m) => (!mx || m.expense > mx.expense ? m : mx), null);
  const [hot, setHot] = useState<number | null>(null);
  const { top, rest, scopeTotal } = useMemo(() => {
    const list = cur.filter((t) => t.kind === "expense" && (!cat || t.category === cat)).sort((a, b) => b.amount - a.amount);
    const topList = list.slice(0, 5);
    const total = list.reduce((s, t) => s + t.amount, 0);
    return { top: topList, rest: total - topList.reduce((s, t) => s + t.amount, 0), scopeTotal: total };
  }, [cur, cat]);
  const pieData: PieSlice[] = [
    ...top.map((t, i) => ({ label: t.description || t.category, value: t.amount, color: PALETTE[i % PALETTE.length] })),
    ...(rest > 0.005 ? [{ label: "Demais gastos", value: rest, color: "#b9ae98" }] : []),
  ];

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
  const split = person === "all" && members.length === 2;
  const diff = split && expense > 0 ? spentBy(pa.id) - expense / 2 : 0;
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap gap-2">
        {chip("all", "Casal")}
        {members.map((m) => chip(m.id, m.name))}
      </div>

      <section data-tour="hero" className="rise overflow-hidden rounded-3xl bg-hero p-6 text-on-hero md:p-8">
        <p className="text-sm text-on-hero-mute">Sobrou em {monthName}</p>
        <p className={`display mt-1 text-[clamp(2.2rem,13.5vw,3.4rem)] font-extrabold leading-none md:text-7xl ${balance < 0 ? "text-neg" : "text-hero-accent"}`}>{brl(balance)}</p>
        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <p><span className="text-on-hero-mute">Entrou </span><b className="text-base">{brl(income)}</b></p>
          <p>
            <span className="text-on-hero-mute">Saiu </span><b className="text-base">{brl(expense)}</b>
            {delta !== null && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${delta > 0 ? "bg-neg/15 text-neg" : "bg-hero-chip text-on-hero"}`}>
                {delta > 0 ? "+" : "−"}{Math.abs(Math.round(delta))}% sobre o mês anterior
              </span>
            )}
          </p>
        </div>

        {split && (
          <div className="mt-7 border-t border-hero-line pt-5">
            <p className="mb-3 text-sm text-on-hero-mute">Quem pagou o quê</p>
            <div className="flex h-4 gap-1" role="img" aria-label={`${pa.name} pagou ${brl(spentBy(pa.id))}, ${pb.name} pagou ${brl(spentBy(pb.id))}`}>
              {expense === 0 && <div className="w-full rounded-full bg-hero-track" />}
              {expense > 0 && members.map((m) => (
                <div key={m.id} className="rounded-full transition-all duration-500" style={{ width: `${(spentBy(m.id) / expense) * 100}%`, background: personColor(m.name), minWidth: spentBy(m.id) > 0 ? 8 : 0 }} />
              ))}
            </div>
            <div className="mt-3 flex justify-between gap-4">
              {members.map((m, i) => (
                <div key={m.id} className={i ? "text-right" : ""}>
                  <p className="text-sm text-on-hero-mute">{m.name}</p>
                  <p className="display text-xl font-bold">{brl(spentBy(m.id))}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-2xl bg-hero-chip px-4 py-3 text-sm">
              {expense === 0 ? "Sem gastos neste mês, então não há nada para dividir." : Math.abs(diff) < 0.005 ? (
                "Estão empatados: ninguém precisa repassar."
              ) : (
                <>Para dividir meio a meio, <b>{diff > 0 ? pb.name : pa.name}</b> repassa <b className="text-hero-accent">{brl(Math.abs(diff))}</b> para <b>{diff > 0 ? pa.name : pb.name}</b>.</>
              )}
            </p>
          </div>
        )}
      </section>

      <div className="@container"><div className="grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
        <section className="card flex min-w-0 flex-col p-5">
          <h2 className="mb-4 text-xl font-bold">Para onde foi</h2>
          {slices.length === 0 ? (
            <p className="text-mute">Nenhum gasto neste mês. Toque em Lançar para adicionar.</p>
          ) : (
            <Scroller fill className="max-h-[17rem] md:max-h-[26rem]">
            <ul className="grid min-h-full content-between gap-1">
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
            </Scroller>
          )}
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 md:contents">
          <section data-tour="grafico" className="card @container p-5">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">Últimos 6 meses</h2>
              <span className="flex items-center gap-3 text-xs text-mute">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ink" />Gastos</span>
                <span className="flex items-center gap-1.5"><span className="h-[3px] w-3 rounded bg-pos" />Renda</span>
              </span>
            </div>
            <Bars data={series} current={month} />
            <p className="mt-1 text-center text-xs text-mute">Toque em um mês para abrir.</p>
            <dl className="mt-4 grid gap-2 @[20rem]:grid-cols-3">
              {[
                ["Gasto médio", brl(avgExpense)],
                ["Renda média", brl(avgIncome)],
                ["Mês mais caro", maxMonth ? brl(maxMonth.expense) : "—", maxMonth ? monthShort(maxMonth.key) : ""],
              ].map(([k, v, sub]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 rounded-xl bg-wash px-3 py-2.5 @[20rem]:block @[20rem]:p-3">
                  <dt className="text-xs text-mute">{k}</dt>
                  <dd className="display whitespace-nowrap @[20rem]:mt-0.5 text-[15px] font-bold leading-tight">{v}</dd>
                  {sub && <dd className="text-xs text-mute @[20rem]:mt-0.5">{sub}</dd>}
                </div>
              ))}
            </dl>
          </section>

          <section data-tour="pizza" className="card @container p-5 @2xl:col-span-2 @5xl:col-span-1">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">{cat ? `${emojiFor(cat)} ${cat}` : "Maiores gastos"}</h2>
              {cat && <button className="text-sm font-semibold text-cobalt" onClick={() => setCat(null)}>Ver todos</button>}
            </div>
            {pieData.length === 0 ? (
              <p className="text-mute">Sem gastos para mostrar.</p>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 @xl:grid-cols-2 @xl:items-center">
                <Pie
                  data={pieData}
                  active={hot}
                  onActive={setHot}
                  centerLabel={hot !== null ? pieData[hot].label.slice(0, 18) : cat ?? "Total de gastos"}
                  centerValue={brl(hot !== null ? pieData[hot].value : scopeTotal)}
                />
                <Scroller className="mt-3 max-h-[15rem]">
                <ul className="grid gap-0.5">
                  {top.map((t, i) => (
                    <li key={t.id} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${hot === i ? "bg-wash" : ""}`}>
                      <span className="flex min-w-0 items-center gap-3">
                        <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: pieData[i].color }} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{t.description || t.category}</span>
                          <span className="flex items-center gap-1.5 text-xs text-mute">
                            {name(t.paid_by) && <Dot name={name(t.paid_by)} />}
                            {dayLabel(t.date)}{name(t.paid_by) ? ` · ${name(t.paid_by)}` : ""}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <b className="display block whitespace-nowrap text-base leading-tight">{brl(t.amount)}</b>
                        <span className="text-xs text-mute">{Math.round((t.amount / scopeTotal) * 100)}%</span>
                      </span>
                    </li>
                  ))}
                  {rest > 0.005 && (
                    <li onMouseEnter={() => setHot(top.length)} onMouseLeave={() => setHot(null)} className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${hot === top.length ? "bg-wash" : ""}`}>
                      <span className="flex items-center gap-3 font-semibold text-mute"><span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: "#b9ae98" }} />Demais gastos</span>
                      <span className="shrink-0 text-right"><b className="display block whitespace-nowrap text-base leading-tight text-ink">{brl(rest)}</b><span className="text-xs text-mute">{Math.round((rest / scopeTotal) * 100)}%</span></span>
                    </li>
                  )}
                </ul>
                </Scroller>
              </div>
            )}
          </section>
        </div>

      {(pending.length > 0 || alerts.length > 0) && (
        <div className="grid gap-5 max-md:order-first md:contents">
          {pending.length > 0 && <div className={alerts.length > 0 ? "@2xl:col-span-2" : "@2xl:col-span-2 @5xl:col-span-3"}><PendingBills rows={pending} month={month} /></div>}

          {alerts.length > 0 && (
            <section className="card p-5 @2xl:col-span-2 @5xl:col-span-1">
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
      </div>

      <div className="col-span-full pt-2 text-center max-md:order-last md:hidden"><TourLink /></div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { brl, dayLabel } from "@/lib/format";
import { Dot } from "./Person";
import TransactionDialog from "./TransactionDialog";
import type { Profile } from "@/lib/types";

export type CalTx = { id: string; kind: "expense" | "income"; amount: number; category: string; description: string; date: string; paid_by: string | null; emoji: string };
export type CalBill = { id: string; name: string; emoji: string | null; amount: number; day: number; paid: boolean };
export type CalDeposit = { date: string; amount: number; goal: string; paid_by: string | null };

const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEK_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export default function CalendarClient({ month, today, txs, bills, deposits, members, fixed, meId }: {
  month: string; today: string; txs: CalTx[]; bills: CalBill[]; deposits: CalDeposit[]; members: Pick<Profile, "id" | "name">[]; fixed: number; meId: string;
}) {
  const [editing, setEditing] = useState<CalTx | null>(null);
  const [adding, setAdding] = useState(false);
  const [y, m] = month.split("-").map(Number);
  const days = new Date(y, m, 0).getDate();
  const offset = new Date(y, m - 1, 1).getDay();
  const iso = (d: number) => `${month}-${String(d).padStart(2, "0")}`;
  const name = (id: string | null) => members.find((p) => p.id === id)?.name ?? "";

  const byDay = useMemo(() => {
    const map = new Map<number, { tx: CalTx[]; bills: CalBill[]; deps: CalDeposit[] }>();
    const get = (d: number) => { if (!map.has(d)) map.set(d, { tx: [], bills: [], deps: [] }); return map.get(d)!; };
    txs.forEach((t) => get(Number(t.date.slice(8))).tx.push(t));
    bills.forEach((b) => get(b.day).bills.push(b));
    deposits.forEach((d) => get(Number(d.date.slice(8))).deps.push(d));
    return map;
  }, [txs, bills, deposits]);

  const firstActive = [...byDay.keys()].sort((a, b) => a - b)[0] ?? 1;
  const initial = today.startsWith(month) ? Number(today.slice(8)) : firstActive;
  const [sel, setSel] = useState(initial);
  useEffect(() => setSel(initial), [month]); // eslint-disable-line react-hooks/exhaustive-deps
  const panel = useRef<HTMLElement>(null);

  const income = txs.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0) + fixed;
  const expense = txs.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  const saved = deposits.reduce((s, d) => s + d.amount, 0);
  const paidBills = bills.filter((b) => b.paid).length;

  const cur = byDay.get(sel) ?? { tx: [], bills: [], deps: [] };
  const dayIn = cur.tx.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  const dayOut = cur.tx.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  const selDate = new Date(y, m - 1, sel);
  const empty = cur.tx.length + cur.bills.length + cur.deps.length === 0;

  const pick = (d: number) => {
    setSel(d);
    if (window.matchMedia("(max-width: 767px)").matches) setTimeout(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const outByDay = new Map<number, number>();
  byDay.forEach((v, d) => outByDay.set(d, v.tx.filter((t) => t.kind === "expense").reduce((a, t) => a + t.amount, 0)));
  const maxOut = Math.max(0, ...outByDay.values());
  const topDay = maxOut > 0 ? [...outByDay.entries()].find(([, v]) => v === maxOut)?.[0] : undefined;
  const todayNum = today.startsWith(month) ? Number(today.slice(8)) : null;

  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:items-start">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <section data-tour="cal-resumo" className="grid grid-cols-3 gap-2 rounded-3xl bg-hero p-4 text-on-hero">
          {([["Entrou", brl(income), "text-hero-pos"], ["Saiu", brl(expense), "text-hero-neg"], ["Sobrou", brl(income - expense), income - expense < 0 ? "text-hero-neg" : ""]] as const).map(([k, v, c]) => (
            <div key={k} className="min-w-0">
              <p className="text-xs font-bold">{k}</p>
              <p className={`display whitespace-nowrap text-[15px] font-extrabold leading-tight min-[400px]:text-lg ${c}`}>{v}</p>
            </div>
          ))}
          <p className="col-span-3 mt-1 border-t border-hero-line pt-2 text-xs text-on-hero-mute">
            {txs.length} {txs.length === 1 ? "lançamento" : "lançamentos"} · {paidBills} de {bills.length} contas pagas{saved > 0 ? ` · ${brl(saved)} guardados` : ""}
            {topDay ? (
              <button type="button" onClick={() => pick(topDay)} className="mt-0.5 block py-2.5 text-left underline-offset-2 hover:underline">Dia mais caro: {topDay}/{String(m).padStart(2, "0")} · {brl(maxOut)}</button>
            ) : null}
          </p>
        </section>

        <section data-tour="cal-grade" className="card p-3 md:p-4">
          <div className="grid grid-cols-7 gap-1 pb-1 text-center text-xs font-semibold text-mute" aria-hidden>
            {WEEK.map((d, i) => <span key={i} className={i === 0 || i === 6 ? "opacity-60" : ""}>{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Dias do mês">
            {cells.map((d, i) => {
              if (d === null) return <span key={`b${i}`} aria-hidden />;
              const info = byDay.get(d);
              const isSel = d === sel;
              const isToday = iso(d) === today;
              const hasIn = info?.tx.some((t) => t.kind === "income");
              const hasOut = info?.tx.some((t) => t.kind === "expense");
              const hasBill = !!info?.bills.length;
              const hasDep = !!info?.deps.length;
              const late = info?.bills.some((b) => !b.paid) && iso(d) < today;
              const out = outByDay.get(d) ?? 0;
              const heat = maxOut > 0 && out > 0 ? Math.round(8 + (out / maxOut) * 24) : 0;
              const net = info ? info.tx.reduce((s, t) => s + (t.kind === "income" ? t.amount : -t.amount), 0) : 0;
              return (
                <button
                  key={d}
                  type="button"
                  role="gridcell"
                  aria-selected={isSel}
                  aria-label={`${d} de ${new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date(y, m - 1, d))}${info ? `, ${info.tx.length + info.bills.length + info.deps.length} movimentações` : ""}`}
                  onClick={() => pick(d)}
                  style={!isSel && heat ? { backgroundColor: `color-mix(in srgb, var(--color-neg) ${heat}%, transparent)` } : undefined}
                  className={`flex aspect-square min-w-0 flex-col items-center justify-start gap-0.5 rounded-xl border p-1 text-sm font-semibold transition md:aspect-[1/0.9] ${isSel ? "border-ink bg-ink text-surface" : isToday ? "border-cobalt/60 bg-surface hover:bg-wash" : "border-transparent hover:bg-wash"}`}
                >
                  <span className={`grid h-6 w-6 place-items-center rounded-full text-[13px] ${isToday && !isSel ? "bg-cobalt text-white" : ""}`}>{d}</span>
                  <span className="flex h-1.5 items-center gap-[3px]" aria-hidden>
                    {hasIn && <i className="h-1.5 w-1.5 rounded-full bg-pos" />}
                    {hasOut && <i className="h-1.5 w-1.5 rounded-full bg-neg" />}
                    {hasBill && <i className={`h-1.5 w-1.5 rounded-full ${late ? "bg-warn ring-1 ring-neg" : "bg-sun"}`} />}
                    {hasDep && <i className="h-1.5 w-1.5 rounded-full bg-cobalt" />}
                  </span>
                  {info && info.tx.length > 0 && <span className={`hidden whitespace-nowrap text-[10px] font-bold md:block ${isSel ? "text-surface" : net < 0 ? "text-neg" : "text-pos"}`}>{net < 0 ? "−" : "+"}{Math.round(Math.abs(net))}</span>}
                </button>
              );
            })}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-mute" aria-label="Legenda">
            <li className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-pos" />Receita</li>
            <li className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-neg" />Despesa</li>
            <li className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-sun" />Conta vence</li>
            <li className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cobalt" />Guardado</li>
            <li className="flex items-center gap-1.5"><i className="h-2 w-4 rounded-full bg-neg/25" />Quanto mais forte, mais gasto</li>
          </ul>
        </section>
      </div>

      <section ref={panel} data-tour="cal-dia" className="card scroll-mt-4 p-4 md:sticky md:top-4" aria-live="polite">
        <div className="flex items-start justify-between gap-2">
          <h2 className="display text-xl font-bold">{dayLabel(iso(sel)).replace(".", "")}</h2>
          <div className="flex shrink-0 items-center gap-1">
            {todayNum !== null && sel !== todayNum && <button type="button" onClick={() => setSel(todayNum)} className="btn-ghost rounded-full px-3 py-1 text-xs font-semibold">Hoje</button>}
            <button type="button" aria-label="Dia anterior" disabled={sel <= 1} onClick={() => setSel(sel - 1)} className="btn-ghost grid h-10 w-10 md:h-8 md:w-8 place-items-center rounded-full border border-line !bg-surface text-lg leading-none !text-ink hover:!bg-wash disabled:opacity-40">‹</button>
            <button type="button" aria-label="Próximo dia" disabled={sel >= days} onClick={() => setSel(sel + 1)} className="btn-ghost grid h-10 w-10 md:h-8 md:w-8 place-items-center rounded-full border border-line !bg-surface text-lg leading-none !text-ink hover:!bg-wash disabled:opacity-40">›</button>
          </div>
        </div>
        <p className="text-sm text-mute">
          {iso(sel) === today ? "Hoje" : WEEK_LONG[selDate.getDay()]}
          {!empty && (dayIn > 0 || dayOut > 0) ? <> · {dayIn > 0 && <b className="text-pos">+{brl(dayIn)}</b>}{dayIn > 0 && dayOut > 0 && " "}{dayOut > 0 && <b className="text-neg">−{brl(dayOut)}</b>}</> : null}
        </p>

        {empty ? (
          <p className="mt-4 rounded-2xl bg-wash px-4 py-6 text-center text-sm text-mute">Nada registrado neste dia. Toque em “Lançar neste dia” para adicionar.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
            {cur.bills.map((b) => (
              <li key={b.id}>
                <Link href={`/contas?m=${month}`} className="flex items-center gap-3 rounded-2xl bg-sun-soft px-3 py-2.5 transition hover:brightness-95">
                  <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-lg">{b.emoji ?? "🧾"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-sun-ink">{b.name}</span>
                    <span className="block text-xs text-sun-ink/80">{b.paid ? "Conta paga" : iso(b.day) < today ? "Conta vencida" : "Conta vence neste dia"}</span>
                  </span>
                  <b className="display shrink-0 whitespace-nowrap text-sun-ink">{b.amount > 0 ? brl(b.amount) : "sem valor"}</b>
                </Link>
              </li>
            ))}
            {cur.tx.map((t) => (
              <li key={t.id}>
               <button type="button" onClick={() => setEditing(t)} aria-label={`Editar ${t.description || t.category}`} className="flex w-full items-center gap-3 rounded-2xl bg-wash px-3 py-2.5 text-left transition hover:brightness-95">
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-lg">{t.emoji || (t.kind === "income" ? "💰" : "🧾")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.description || t.category}</span>
                  <span className="flex items-center gap-1.5 text-xs text-mute">
                    {name(t.paid_by) && <Dot name={name(t.paid_by)} />}
                    {t.category} · {name(t.paid_by) || "Casal"}
                  </span>
                </span>
                <b className={`display shrink-0 whitespace-nowrap ${t.kind === "income" ? "text-pos" : "text-neg"}`}>{t.kind === "income" ? "+" : "−"} {brl(t.amount)}</b>
               </button>
              </li>
            ))}
            {cur.deps.map((d, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-wash px-3 py-2.5">
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-lg">🐷</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">Guardado</span>
                  <span className="block truncate text-xs text-mute">{d.goal}{name(d.paid_by) ? ` · ${name(d.paid_by)}` : ""}</span>
                </span>
                <b className="display shrink-0 whitespace-nowrap text-cobalt">{brl(d.amount)}</b>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => setAdding(true)} className="btn mt-4 w-full">+ Lançar neste dia</button>
        <Link href={`/transacoes?m=${month}`} className="mt-3 inline-block py-2 text-sm font-semibold text-cobalt">Ver todos os lançamentos do mês</Link>
      </section>
      <TransactionDialog open={adding || !!editing} onClose={() => { setAdding(false); setEditing(null); }} members={members as Profile[]} meId={meId} initial={editing ? { ...editing } : null} defaultDate={iso(sel)} />
    </div>
  );
}

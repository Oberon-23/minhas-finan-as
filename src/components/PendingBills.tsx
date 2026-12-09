"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { brl, monthShort } from "@/lib/format";

type Row = { id: string; name: string; due_day: number; amount: number; overdue: boolean };

const KEY = "contas-lembretes";
const Bell = ({ on }: { on: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" />
  </svg>
);

function when(days: number | null, overdue: boolean) {
  if (overdue) return "atrasada";
  if (days === null) return "";
  if (days <= 0) return "vence hoje";
  if (days === 1) return "vence amanhã";
  return `vence em ${days} dias`;
}

export default function PendingBills({ rows, month }: { rows: Row[]; month: string }) {
  const [on, setOn] = useState<string[]>([]);
  const [today, setToday] = useState<Date | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    setToday(new Date());
    try { setOn(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch {}
  }, []);

  const isCurrent = today ? month === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}` : false;
  const daysTo = (d: number) => (today && isCurrent ? d - today.getDate() : null);

  // avisa (uma vez por dia) quando uma conta com lembrete vence em até 2 dias
  useEffect(() => {
    if (!today || !isCurrent || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const stamp = today.toDateString();
    try { if (localStorage.getItem(KEY + "-aviso") === stamp) return; } catch {}
    const due = rows.filter((r) => on.includes(r.id) && (r.overdue || (daysTo(r.due_day) ?? 99) <= 2));
    if (!due.length) return;
    new Notification("Contas Casal", { body: due.map((r) => `${r.name}: ${when(daysTo(r.due_day), r.overdue)}`).join("\n") });
    try { localStorage.setItem(KEY + "-aviso", stamp); } catch {}
  }, [on, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (id: string) => {
    const next = on.includes(id) ? on.filter((x) => x !== id) : [...on, id];
    if (next.length > on.length && typeof Notification !== "undefined" && Notification.permission === "default") {
      const r = await Notification.requestPermission();
      setNote(r === "granted" ? null : "Lembrete salvo, mas as notificações estão bloqueadas neste navegador. O aviso aparece aqui no resumo.");
    }
    setOn(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  };

  const SHOW = 5;
  const list = rows.slice(0, SHOW);
  const active = rows.filter((r) => on.includes(r.id));
  const late = rows.filter((r) => r.overdue);
  const total = rows.reduce((t, r) => t + r.amount, 0);
  const lateTotal = late.reduce((t, r) => t + r.amount, 0);
  const next = rows.find((r) => !r.overdue) ?? rows[0];
  const nd = next ? daysTo(next.due_day) : null;
  const soon = !!next && !next.overdue && nd !== null && nd <= 2;

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Contas a pagar</h2>
        <Link href={`/contas?m=${month}`} className="text-sm font-semibold text-cobalt">Ver todas</Link>
      </div>

      {late.length > 0 && (
        <Link href={`/contas?m=${month}`} className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-neg/12 px-4 py-3 text-neg">
          <span className="font-semibold">{late.length} {late.length === 1 ? "conta atrasada" : "contas atrasadas"}</span>
          <span className="display text-lg font-bold">{brl(lateTotal)}</span>
        </Link>
      )}

      {next && !next.overdue && (
        <div className={`mb-3 rounded-2xl p-4 ${soon ? "bg-lime text-[#14161c]" : "bg-wash"}`}>
          <p className={`text-sm ${soon ? "text-[#14161c]/70" : "text-mute"}`}>Próxima a vencer</p>
          <div className="mt-0.5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="display text-2xl font-extrabold leading-tight">{next.name}</p>
              <p className="text-sm font-semibold">{when(nd, false) || `dia ${next.due_day}`}{next.amount ? ` · ${brl(next.amount)}` : ""}</p>
            </div>
            <button
              onClick={() => toggle(next.id)}
              aria-pressed={on.includes(next.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95 ${on.includes(next.id) ? "bg-[#14161c] text-white" : soon ? "bg-[#14161c]/10" : "bg-surface"}`}
            >
              <Bell on={on.includes(next.id)} />
              {on.includes(next.id) ? "Lembrando" : "Lembrar"}
            </button>
          </div>
        </div>
      )}

      {active.length > 0 && (
        <div className="mb-3 rounded-2xl border border-line p-3">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="text-cobalt"><Bell on /></span>Lembretes ativos ({active.length})</p>
          <ul className="flex flex-wrap gap-2">
            {active.map((r) => {
              const d = daysTo(r.due_day);
              const hot = r.overdue || (d !== null && d <= 2);
              return (
                <li key={r.id}>
                  <button onClick={() => toggle(r.id)} aria-label={`Remover lembrete de ${r.name}`} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${hot ? "bg-lime text-[#14161c]" : "bg-wash"}`}>
                    {r.name}
                    <span className="font-normal opacity-70">{when(d, r.overdue) || `dia ${r.due_day}`}</span>
                    <span aria-hidden className="opacity-50">×</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {note && <p className="mb-2 rounded-xl bg-wash p-3 text-sm text-mute">{note}</p>}

      <ul className="divide-y divide-line">
        {list.map((b) => {
          const d = daysTo(b.due_day);
          return (
            <li key={b.id} className="flex items-center gap-3 py-3">
              <span className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-wash py-1 leading-none">
                <span className="font-display text-lg font-bold">{b.due_day}</span>
                <span className="mt-0.5 text-[10px] font-semibold text-mute">{monthShort(month)}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{b.name}</span>
                <span className="flex flex-wrap items-center gap-x-2 text-sm">
                  {b.amount ? <b>{brl(b.amount)}</b> : <span className="text-mute">sem valor</span>}
                  <span className={b.overdue ? "font-semibold text-neg" : "text-mute"}>{when(d, b.overdue) || `vence dia ${b.due_day}`}</span>
                </span>
              </span>
              {b.overdue ? (
                <Link href={`/contas?m=${month}`} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-cobalt transition hover:bg-wash">Pagar</Link>
              ) : (
                <button onClick={() => toggle(b.id)} aria-pressed={on.includes(b.id)} aria-label={`${on.includes(b.id) ? "Desativar" : "Ativar"} lembrete de ${b.name}`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition ${on.includes(b.id) ? "bg-cobalt text-white" : "text-mute hover:bg-wash"}`}>
                  <Bell on={on.includes(b.id)} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3 text-sm">
        <span className="text-mute">{rows.length > SHOW ? `+ ${rows.length - SHOW} ${rows.length - SHOW === 1 ? "conta" : "contas"} · ` : ""}Total em aberto</span>
        <b className="display text-lg">{brl(total)}</b>
      </div>
    </section>
  );
}

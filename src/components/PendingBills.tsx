"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { brl } from "@/lib/format";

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

  const list = rows.slice(0, 6);
  const active = rows.filter((r) => on.includes(r.id));
  const next = list[0];
  const nd = next ? daysTo(next.due_day) : null;
  const urgent = next && (next.overdue || (nd !== null && nd <= 2));

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Contas a pagar</h2>
        <Link href={`/contas?m=${month}`} className="text-sm font-semibold text-cobalt">Ver todas</Link>
      </div>

      {next && (
        <div className={`mb-3 flex items-center justify-between gap-3 rounded-2xl p-4 ${urgent ? "bg-lime text-[#14161c]" : "bg-wash"}`}>
          <div className="min-w-0">
            <p className={`text-sm ${urgent ? "text-[#14161c]/70" : "text-mute"}`}>Próxima conta</p>
            <p className="display truncate text-2xl font-extrabold leading-tight">{next.name}</p>
            <p className="text-sm font-semibold">{when(nd, next.overdue) || `dia ${next.due_day}`}{next.amount ? ` · ${brl(next.amount)}` : ""}</p>
          </div>
          <button
            onClick={() => toggle(next.id)}
            aria-pressed={on.includes(next.id)}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95 ${on.includes(next.id) ? "bg-[#14161c] text-white" : urgent ? "bg-[#14161c]/10" : "bg-surface"}`}
          >
            <Bell on={on.includes(next.id)} />
            {on.includes(next.id) ? "Lembrando" : "Lembrar"}
          </button>
        </div>
      )}
      {active.length > 0 && (
        <div className="mb-3 rounded-2xl border border-line p-3">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="text-cobalt"><Bell on /></span>Lembretes ativos ({active.length})</p>
          <ul className="flex flex-wrap gap-2">
            {active.map((r) => {
              const d = daysTo(r.due_day);
              const soon = r.overdue || (d !== null && d <= 2);
              return (
                <li key={r.id}>
                  <button onClick={() => toggle(r.id)} aria-label={`Remover lembrete de ${r.name}`} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${soon ? "bg-lime text-[#14161c]" : "bg-wash"}`}>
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
            <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-3">
                <span className={`grid h-9 w-9 place-items-center rounded-lg font-display text-sm font-bold ${b.overdue ? "bg-neg text-white" : "bg-wash"}`}>{b.due_day}</span>
                <span>
                  <span className="block font-semibold">{b.name}</span>
                  <span className={`text-xs ${b.overdue ? "font-semibold text-neg" : "text-mute"}`}>{when(d, b.overdue) || `vence dia ${b.due_day}`}{b.amount ? ` · ${brl(b.amount)}` : ""}</span>
                </span>
              </span>
              <button onClick={() => toggle(b.id)} aria-pressed={on.includes(b.id)} aria-label={`${on.includes(b.id) ? "Desativar" : "Ativar"} lembrete de ${b.name}`} className={`grid h-9 w-9 place-items-center rounded-full transition ${on.includes(b.id) ? "bg-cobalt text-white" : "text-mute hover:bg-wash"}`}>
                <Bell on={on.includes(b.id)} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

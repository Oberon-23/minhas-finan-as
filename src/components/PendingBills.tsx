"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { brl, monthShort } from "@/lib/format";

type Row = { id: string; name: string; emoji?: string | null; due_day: number; amount: number; overdue: boolean };

const KEY = "contas-lembretes";
const Bell = ({ on }: { on: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" />
  </svg>
);

export function billEmoji(name: string, chosen?: string | null) {
  if (chosen) return chosen;
  const n = name.toLowerCase();
  if (/aluguel|parcela|apartamento|financ/.test(n)) return "🏠";
  if (/condom/.test(n)) return "🏢";
  if (/água|agua/.test(n)) return "💧";
  if (/luz|energia/.test(n)) return "💡";
  if (/gás|gas/.test(n)) return "🔥";
  if (/internet|wi-?fi/.test(n)) return "📶";
  if (/iptu|imposto/.test(n)) return "🧾";
  return "📌";
}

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
  const next = rows.find((r) => !r.overdue);
  const nd = next ? daysTo(next.due_day) : null;
  const soon = !!next && nd !== null && nd <= 2;
  const hello = late.length > 0 ? "Vamos colocar as atrasadas em dia?" : soon ? "Fique de olho: tem conta chegando 👀" : "Tudo tranquilo por enquanto 😌";

  return (
    <section className="@container rounded-3xl border border-sun/50 bg-sun-soft p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Contas a pagar</h2>
          <p className="text-sm text-sun-ink">{hello}</p>
        </div>
        <Link href={`/contas?m=${month}`} className="shrink-0 rounded-full bg-sun px-3.5 py-1.5 max-md:grid max-md:min-h-10 max-md:place-items-center text-sm font-semibold text-[#14161c] transition active:scale-95">Ver todas</Link>
      </div>

      <div className="grid gap-x-6 @2xl:grid-cols-2">
        <div>
      {late.length > 0 && (
        <Link href={`/contas?m=${month}`} className="hov-lift mb-3 flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
          <span className="font-semibold">⚠️ {late.length} {late.length === 1 ? "conta passou" : "contas passaram"} do vencimento</span>
          <span className="display shrink-0 text-lg font-bold text-neg">{brl(lateTotal)}</span>
        </Link>
      )}

      {next && (
        <div className="mb-3 rounded-2xl bg-sun p-4 text-[#14161c]">
          <p className="text-sm font-semibold text-[#14161c]/70">{when(nd, false) ? `Próxima: ${when(nd, false)}` : "Próxima conta"}</p>
          <div className="mt-1 flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/60 text-2xl" aria-hidden>{billEmoji(next.name, next.emoji)}</span>
            <div className="min-w-0 flex-1">
              <p className="display text-2xl font-bold leading-tight">{next.name}</p>
              <p className="text-sm font-semibold">{next.amount ? brl(next.amount) : "valor a definir"} · dia {next.due_day}</p>
            </div>
          </div>
          <button
            onClick={() => toggle(next.id)}
            aria-pressed={on.includes(next.id)}
            className={`hov-lift mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition active:scale-[.98] ${on.includes(next.id) ? "bg-[#14161c] text-white" : "bg-white/70 hover:bg-white"}`}
          >
            <Bell on={on.includes(next.id)} />
            {on.includes(next.id) ? "Vou te avisar" : "Me avise antes de vencer"}
          </button>
        </div>
      )}

      {active.length > 0 && (
        <div className="mb-3 rounded-2xl bg-surface p-3">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="text-sun-ink"><Bell on /></span>Vou te avisar sobre ({active.length})</p>
          <ul className="flex flex-wrap gap-2">
            {active.map((r) => {
              const d = daysTo(r.due_day);
              return (
                <li key={r.id}>
                  <button onClick={() => toggle(r.id)} aria-label={`Remover lembrete de ${r.name}`} className="hov-lift inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1.5 text-sm font-semibold text-[#14161c]">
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
      {note && <p className="mb-3 rounded-xl bg-surface p-3 text-sm text-mute">{note}</p>}

        </div>
        <div className="@2xl:col-start-2 @2xl:row-span-2 @2xl:row-start-1">
      <ul className="grid gap-2">
        {list.map((b) => {
          const d = daysTo(b.due_day);
          return (
            <li key={b.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sun/30 text-xl" aria-hidden>{billEmoji(b.name, b.emoji)}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{b.name}</span>
                <span className="text-sm text-mute">
                  {b.amount ? <b className="text-ink">{brl(b.amount)}</b> : "sem valor"} · <span className={b.overdue ? "font-semibold text-neg" : ""}>{b.overdue ? `venceu dia ${b.due_day}` : when(d, false) || `dia ${b.due_day}`}</span>
                </span>
              </span>
              {b.overdue ? (
                <Link href={`/contas?m=${month}`} className="shrink-0 rounded-full bg-sun px-3.5 py-1.5 max-md:grid max-md:min-h-10 max-md:place-items-center text-sm font-semibold text-[#14161c] transition active:scale-95">Pagar</Link>
              ) : (
                <button onClick={() => toggle(b.id)} aria-pressed={on.includes(b.id)} aria-label={`${on.includes(b.id) ? "Desativar" : "Ativar"} lembrete de ${b.name}`} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition ${on.includes(b.id) ? "bg-sun text-[#14161c]" : "text-mute hover:bg-wash"}`}>
                  <Bell on={on.includes(b.id)} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

        </div>
        <div className="@2xl:col-start-1 @2xl:row-start-2">
      <a href="/agenda.ics" download className="hov-lift mt-4 flex items-center gap-3 rounded-2xl border border-sun/60 bg-surface p-3 transition active:scale-[.99]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sun text-xl" aria-hidden>📅</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">Levar para a agenda</span>
          <span className="text-sm text-mute">Baixe o arquivo e abra no Google Agenda. O Muse avisa pelos eventos de lá.</span>
        </span>
      </a>

        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between px-1 text-sm">
        <span className="text-sun-ink">{rows.length > SHOW ? `+ ${rows.length - SHOW} ${rows.length - SHOW === 1 ? "conta" : "contas"} · ` : ""}Total em aberto</span>
        <b className="display text-xl">{brl(total)}</b>
      </div>
    </section>
  );
}

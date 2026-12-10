"use client";
import { useRef, useState, useTransition } from "react";
import { deleteTransaction } from "@/app/actions";
import { useConfirm } from "./Confirm";
import TransactionDialog from "./TransactionDialog";
import { Dot } from "./Person";
import { brl, dayLabel } from "@/lib/format";
import { useCategories } from "./Categories";
import type { Profile, Transaction } from "@/lib/types";

const W = 84;

/** Linha que, no celular, abre uma lixeira ao arrastar para a esquerda. */
function SwipeRow({ open, onOpen, onClose, onDelete, busy, children }: { open: boolean; onOpen: () => void; onClose: () => void; onDelete: () => void; busy: boolean; children: React.ReactNode }) {
  const [dx, setDx] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number; base: number; lock: "h" | "v" | null } | null>(null);
  const moved = useRef(false);
  const base = open ? -W : 0;
  const x = dx ?? base;

  return (
    <div className="relative overflow-hidden">
      <button
        type="button"
        aria-label="Excluir lançamento"
        tabIndex={open ? 0 : -1}
        disabled={busy}
        onClick={onDelete}
        className="absolute inset-y-0 right-0 grid place-items-center bg-neg text-white md:hidden"
        style={{ width: W }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
      </button>
      <div
        className="relative bg-surface"
        style={{ transform: `translateX(${x}px)`, transition: dx === null ? "transform .22s ease" : "none", touchAction: "pan-y" }}
        onTouchStart={(e) => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY, base, lock: null }; moved.current = false; }}
        onTouchMove={(e) => {
          const st = start.current; if (!st) return;
          const t = e.touches[0]; const ddx = t.clientX - st.x; const ddy = t.clientY - st.y;
          if (!st.lock) { if (Math.abs(ddx) < 6 && Math.abs(ddy) < 6) return; st.lock = Math.abs(ddx) > Math.abs(ddy) ? "h" : "v"; }
          if (st.lock === "h") { moved.current = true; setDx(Math.max(-W - 24, Math.min(0, st.base + ddx))); }
        }}
        onTouchEnd={() => {
          const cur = dx; start.current = null;
          if (cur === null) return;
          setDx(null);
          if (cur < -W / 2) onOpen(); else onClose();
        }}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } else if (open) { e.stopPropagation(); e.preventDefault(); onClose(); } }}
      >
        {children}
      </div>
    </div>
  );
}

export default function TransactionList({
  items,
  members,
  meId,
}: {
  items: Transaction[];
  members: Pick<Profile, "id" | "name">[];
  meId: string;
}) {
  const { emojiFor } = useCategories();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [swiped, setSwiped] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const confirm = useConfirm();
  const remove = async (t: Transaction) => {
    const ok = await confirm({ title: "Excluir lançamento?", body: `${t.description || t.category} · ${brl(t.amount)}. Isso não pode ser desfeito.`, emoji: "🗑️", tone: "warn", confirmLabel: "Excluir" });
    if (!ok) return setSwiped(null);
    start(async () => { await deleteTransaction(t.id); setSwiped(null); });
  };
  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "";

  const days = new Map<string, Transaction[]>();
  items.forEach((t) => days.set(t.date, [...(days.get(t.date) ?? []), t]));

  if (items.length === 0)
    return <p className="rounded-2xl border border-dashed border-line p-8 text-center text-mute">Nenhum lançamento neste mês. Toque em Lançar para adicionar o primeiro.</p>;

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        {[...days.entries()].map(([d, list]) => {
          const net = list.reduce((s, t) => s + (t.kind === "income" ? t.amount : -t.amount), 0);
          return (
            <section key={d}>
              <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 px-1">
                <h3 className="font-display text-lg font-bold first-letter:uppercase">{dayLabel(d)}</h3>
                <span className="text-sm text-mute">{net < 0 ? "−" : "+"} {brl(Math.abs(net))}</span>
              </div>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {list.map((t) => (
                  <li key={t.id}>
                    <SwipeRow open={swiped === t.id} onOpen={() => setSwiped(t.id)} onClose={() => setSwiped((c) => (c === t.id ? null : c))} onDelete={() => remove(t)} busy={busy}>
                    <button className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-wash" onClick={() => setEditing(t)}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-wash text-xl">{t.emoji || emojiFor(t.category)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{t.description || t.category}</span>
                        <span className="flex items-center gap-1.5 text-xs text-mute">
                          {name(t.paid_by) && <Dot name={name(t.paid_by)} />}
                          {t.category} · {name(t.paid_by) || "Casal"}
                        </span>
                      </span>
                      <b className={`shrink-0 font-display text-base min-[360px]:text-lg ${t.kind === "income" ? "text-pos" : ""}`}>
                        {t.kind === "income" ? "+" : "−"} {brl(t.amount)}
                      </b>
                    </button>
                    </SwipeRow>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <TransactionDialog open={!!editing} onClose={() => setEditing(null)} members={members} meId={meId} initial={editing} />
    </>
  );
}

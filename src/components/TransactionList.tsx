"use client";
import { useState } from "react";
import TransactionDialog from "./TransactionDialog";
import { Dot } from "./Person";
import { brl, dayLabel } from "@/lib/format";
import { useCategories } from "./Categories";
import type { Profile, Transaction } from "@/lib/types";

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
                    <button className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-wash" onClick={() => setEditing(t)}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-wash text-xl">{t.emoji || emojiFor(t.category)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{t.description || t.category}</span>
                        <span className="flex items-center gap-1.5 text-xs text-mute">
                          {name(t.paid_by) && <Dot name={name(t.paid_by)} />}
                          {t.category}{name(t.paid_by) ? ` · ${name(t.paid_by)}` : ""}
                        </span>
                      </span>
                      <b className={`shrink-0 font-display text-base min-[360px]:text-lg ${t.kind === "income" ? "text-pos" : ""}`}>
                        {t.kind === "income" ? "+" : "−"} {brl(t.amount)}
                      </b>
                    </button>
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

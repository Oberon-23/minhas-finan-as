"use client";
import { useState } from "react";
import TransactionDialog from "./TransactionDialog";
import { brl, dayLabel } from "@/lib/format";
import { emojiFor } from "@/lib/categories";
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
  const [editing, setEditing] = useState<Transaction | null>(null);
  const name = (id: string | null) => members.find((m) => m.id === id)?.name ?? "";

  const days = new Map<string, Transaction[]>();
  items.forEach((t) => days.set(t.date, [...(days.get(t.date) ?? []), t]));

  if (items.length === 0) return <p className="card text-sm text-violet-900/60">Nada por aqui. Toque no + para lançar.</p>;

  return (
    <>
      <div className="grid gap-3">
        {[...days.entries()].map(([d, list]) => (
          <section key={d}>
            <h3 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-violet-900/50">{dayLabel(d)}</h3>
            <ul className="card divide-y divide-violet-50 p-0">
              {list.map((t) => (
                <li key={t.id}>
                  <button className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-soft" onClick={() => setEditing(t)}>
                    <span className="text-2xl">{emojiFor(t.category)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{t.description || t.category}</span>
                      <span className="block text-xs text-violet-900/50">{t.category}{name(t.paid_by) ? ` · ${name(t.paid_by)}` : ""}</span>
                    </span>
                    <b className={t.kind === "income" ? "text-emerald-700" : "text-rose-700"}>
                      {t.kind === "income" ? "+" : "−"} {brl(t.amount)}
                    </b>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <TransactionDialog open={!!editing} onClose={() => setEditing(null)} members={members} meId={meId} initial={editing} />
    </>
  );
}

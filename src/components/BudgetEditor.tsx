"use client";
import { useState, useTransition } from "react";
import { saveBudget } from "@/app/actions";
import { brl } from "@/lib/format";
import { parseAmount } from "@/lib/parse";
import { emojiFor } from "@/lib/categories";

type Item = { category: string; spent: number; limit: number | null };

export default function BudgetEditor({ items }: { items: Item[] }) {
  const [vals, setVals] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.category, i.limit ? String(i.limit).replace(".", ",") : ""])),
  );
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="grid gap-2">
      {msg && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{msg}</p>}
      {items.map((i) => {
        const pct = i.limit ? Math.min(100, (i.spent / i.limit) * 100) : 0;
        const over = !!i.limit && i.spent > i.limit;
        return (
          <div key={i.category} className="card">
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-medium">{emojiFor(i.category)} {i.category}</span>
              <span className={over ? "font-semibold text-red-600" : "text-violet-900/70"}>
                {brl(i.spent)}{i.limit ? ` / ${brl(i.limit)}` : ""}
              </span>
            </div>
            {i.limit ? (
              <div className="mb-2 h-2 rounded-full bg-violet-100">
                <div className={`h-2 rounded-full ${over ? "bg-red-500" : pct > 80 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
              </div>
            ) : null}
            <div className="flex gap-2">
              <input
                className="input"
                inputMode="decimal"
                placeholder="Limite mensal (vazio = sem limite)"
                value={vals[i.category]}
                onChange={(e) => setVals({ ...vals, [i.category]: e.target.value })}
              />
              <button
                className="btn"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await saveBudget(i.category, parseAmount(vals[i.category]) ?? 0);
                    setMsg(r.ok ? null : r.error);
                  })
                }
              >
                Salvar
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

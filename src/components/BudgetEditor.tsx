"use client";
import { useState, useTransition } from "react";
import { saveBudget } from "@/app/actions";
import { brl, moneyFromNumber } from "@/lib/format";
import { parseAmount } from "@/lib/parse";
import { MoneyInput } from "./Fields";
import { emojiFor } from "@/lib/categories";

type Item = { category: string; spent: number; limit: number | null };

export default function BudgetEditor({ items }: { items: Item[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [val, setVal] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const open = (i: Item) => { setMsg(null); setVal(moneyFromNumber(i.limit)); setEditing(i.category); };
  const run = (fn: () => ReturnType<typeof saveBudget>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { setMsg(null); after?.(); } else setMsg(r.error);
    });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {msg && <p className="rounded-lg bg-wash p-2 text-sm text-neg">{msg}</p>}
      {items.map((i) => {
        const pct = i.limit ? Math.min(100, (i.spent / i.limit) * 100) : 0;
        const over = !!i.limit && i.spent > i.limit;
        const isEditing = editing === i.category;
        return (
          <div key={i.category} className="card">
            <div className="mb-1 flex flex-wrap justify-between gap-x-3 text-sm">
              <span className="font-medium">{emojiFor(i.category)} {i.category}</span>
              <span className={over ? "font-semibold text-neg" : "text-mute"}>
                {brl(i.spent)}{i.limit ? ` / ${brl(i.limit)}` : ""}
              </span>
            </div>
            {i.limit ? (
              <div className="mb-1 h-2 overflow-hidden rounded-full bg-line">
                <div className={`h-full rounded-full ${over ? "bg-neg" : pct > 80 ? "bg-warn" : "bg-pos"}`} style={{ width: `${pct}%` }} />
              </div>
            ) : (
              !isEditing && <p className="text-sm text-mute">Sem limite definido.</p>
            )}

            {isEditing ? (
              <div className="mt-2 grid gap-2">
                <MoneyInput className="input" placeholder="Limite mensal" value={val} onChange={setVal} autoFocus aria-label={`Limite de ${i.category}`} />
                <div className="flex gap-2">
                  <button className="btn-ghost" disabled={pending} onClick={() => setEditing(null)}>Cancelar</button>
                  <button
                    className="btn flex-1"
                    disabled={pending}
                    onClick={() => {
                      const v = parseAmount(val);
                      if (!v) return setMsg("Informe um valor maior que zero. Para tirar o limite, use Excluir.");
                      run(() => saveBudget(i.category, v), () => setEditing(null));
                    }}
                  >
                    Salvar limite
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex gap-1">
                <button className="btn-ghost px-2 text-sm" onClick={() => open(i)}>{i.limit ? "Editar" : "Definir limite"}</button>
                {i.limit ? (
                  <button
                    className="btn-ghost px-2 text-sm text-neg"
                    disabled={pending}
                    onClick={() => confirm(`Excluir o limite de ${i.category}? Os lançamentos não serão apagados.`) && run(() => saveBudget(i.category, 0))}
                  >
                    Excluir
                  </button>
                ) : null}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

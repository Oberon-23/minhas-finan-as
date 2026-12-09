"use client";
import { useState, useTransition } from "react";
import { deleteCategory, hideBudgetCategory, saveBudget } from "@/app/actions";
import CategorySheet from "./CategorySheet";
import { useConfirm } from "./Confirm";
import { brl, moneyFromNumber } from "@/lib/format";
import { parseAmount } from "@/lib/parse";
import { MoneyInput } from "./Fields";
import { useCategories } from "./Categories";

type Item = { category: string; spent: number; limit: number | null };

export default function BudgetEditor({ items, hidden = [] }: { items: Item[]; hidden?: string[] }) {
  const confirm = useConfirm();
  const { emojiFor, isCustom } = useCategories();
  const [sheet, setSheet] = useState<{ name: string; emoji: string } | "new" | null>(null);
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
      <button className="btn-ghost justify-self-start text-sm font-semibold text-cobalt" onClick={() => setSheet("new")}>+ Nova categoria</button>
      {sheet && <CategorySheet initial={sheet === "new" ? undefined : sheet} onClose={() => setSheet(null)} />}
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
                {isCustom(i.category) && <button className="btn-ghost px-2 text-sm" onClick={() => setSheet({ name: i.category, emoji: emojiFor(i.category) })}>Trocar emoji</button>}
                <button
                  className="btn-ghost px-2 text-sm text-neg"
                  disabled={pending}
                  onClick={async () => {
                    const ok = await confirm(
                      isCustom(i.category)
                        ? { title: `Excluir a categoria ${i.category}?`, body: "Ela some das listas. Os lançamentos já feitos continuam existindo.", emoji: emojiFor(i.category) }
                        : i.limit
                        ? { title: `Excluir o limite de ${i.category}?`, body: "Os lançamentos dessa categoria não serão apagados.", emoji: emojiFor(i.category) }
                        : { title: `Excluir ${i.category} do orçamento?`, body: "A categoria some desta lista. Os lançamentos não serão apagados e você pode restaurá-la depois.", emoji: emojiFor(i.category) },
                    );
                    if (ok) run(() => (isCustom(i.category) ? deleteCategory(i.category) : i.limit ? saveBudget(i.category, 0) : hideBudgetCategory(i.category)));
                  }}
                >
                  Excluir
                </button>
              </div>
            )}
          </div>
        );
      })}
      {hidden.length > 0 && (
        <details className="group mt-1 rounded-2xl">
          <summary className="flex cursor-pointer list-none items-center justify-between px-1 py-2 font-semibold text-mute">
            <span>Categorias excluídas <span className="font-normal">({hidden.length})</span></span>
            <span className="text-sm text-cobalt group-open:hidden">Mostrar</span>
          </summary>
          <ul className="grid gap-2">
            {hidden.map((c) => (
              <li key={c} className="card flex items-center justify-between gap-3">
                <span className="min-w-0 truncate font-medium">{emojiFor(c)} {c}</span>
                <button className="btn-ghost px-2 text-sm text-cobalt" disabled={pending} onClick={() => run(() => saveBudget(c, 0))}>Restaurar</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

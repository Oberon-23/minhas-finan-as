"use client";
import { useState, useTransition } from "react";
import { deleteCategory, hideBudgetCategory, saveBudget } from "@/app/actions";
import { IconPlus } from "./Icons";
import CategorySheet from "./CategorySheet";
import { BUDGET_GROUPS } from "@/lib/categories";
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

  const placed = new Set(BUDGET_GROUPS.flatMap((g) => g.categories));
  const bySection = (cats: (i: Item) => boolean) => items.filter(cats);
  const sections = [
    ...BUDGET_GROUPS.map((g) => ({ title: g.title, emoji: g.emoji, items: bySection((i) => g.categories.includes(i.category)) })),
    { title: "Minhas categorias", emoji: "⭐", items: bySection((i) => isCustom(i.category)) },
    { title: "Outros", emoji: "📦", items: bySection((i) => i.category === "Outros" || (!placed.has(i.category) && !isCustom(i.category))) },
  ].filter((sec) => sec.items.length > 0);

  const renderCard = (i: Item) => {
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
              <div className="-ml-3 mt-2 flex flex-wrap gap-1">
                <button className="btn-ghost px-2 text-sm" onClick={() => open(i)}>{i.limit ? "Editar" : "Definir limite"}</button>
                {isCustom(i.category) && <button className="btn-ghost px-2 text-sm" onClick={() => setSheet({ name: i.category, emoji: emojiFor(i.category) })}>Trocar emoji</button>}
                <button
                  className="btn-ghost px-2 text-sm !text-neg"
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
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <button
        data-tour="nova-categoria"
        className="btn w-full justify-center gap-3 py-3.5 text-base"
        onClick={() => setSheet("new")}
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-blush text-[#14161c]"><IconPlus /></span>
        Nova categoria
      </button>
      <p className="-mt-1 px-1 text-center text-xs text-mute">Crie a sua (Pets, Presentes, Viagens…) e escolha um emoji.</p>
      {sheet && <CategorySheet initial={sheet === "new" ? undefined : sheet} onClose={() => setSheet(null)} />}
      {msg && <p className="rounded-lg bg-wash p-2 text-sm text-neg">{msg}</p>}
      {sections.map((sec) => (
        <section key={sec.title} className="grid gap-2 pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
            <h2 className="flex items-center gap-2 text-xl font-bold"><span aria-hidden>{sec.emoji}</span>{sec.title}</h2>
            <span className="text-sm text-mute">Gasto no mês <b className="text-ink">{brl(sec.items.reduce((t, i) => t + i.spent, 0))}</b></span>
          </div>
          {sec.items.map((i) => renderCard(i))}
        </section>
      ))}
      {hidden.length > 0 && (
        <details className="group mt-1 rounded-2xl">
          <summary className="flex cursor-pointer list-none items-center justify-between px-1 py-2 font-semibold text-mute">
            <span>Categorias excluídas <span className="font-normal">({hidden.length})</span></span>
            <span className="text-sm font-semibold text-cobalt"><span className="group-open:hidden">Mostrar ↓</span><span className="hidden group-open:inline">Recolher ↑</span></span>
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

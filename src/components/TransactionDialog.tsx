"use client";
import { CapInput, MoneyInput } from "./Fields";
import { useConfirm } from "./Confirm";
import { moneyFromNumber } from "@/lib/format";
import { useEffect, useState, useTransition } from "react";
import { saveTransaction, deleteTransaction } from "@/app/actions";
import type { Kind } from "@/lib/categories";
import { useCategories } from "./Categories";
import CategorySheet from "./CategorySheet";
import { EmojiField } from "./EmojiPicker";
import { parseAmount, parseEntry } from "@/lib/parse";
import { todayISO } from "@/lib/format";
import type { Profile, Transaction } from "@/lib/types";

type Props = {
  open: boolean;
  onClose: () => void;
  members: Pick<Profile, "id" | "name">[];
  meId: string;
  initial?: Transaction | null;
  defaultDate?: string;
};

export default function TransactionDialog({ open, onClose, members, meId, initial, defaultDate }: Props) {
  const [kind, setKind] = useState<Kind>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Outros");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [paidBy, setPaidBy] = useState<string>(meId);
  const [quick, setQuick] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const confirm = useConfirm();
  const { expense, income, emojiFor } = useCategories();
  const [newCat, setNewCat] = useState(false);
  const [emoji, setEmoji] = useState("");

  useEffect(() => {
    if (!open || initial) return;
    setPaidBy(kind === "income" ? "" : meId);
  }, [open, initial, kind, meId]);

  useEffect(() => {
    if (!open) return;
    setMsg(null);
    setQuick("");
    if (initial) {
      setKind(initial.kind);
      setAmount(moneyFromNumber(initial.amount));
      setCategory(initial.category);
      setDescription(initial.description);
      setEmoji(initial.emoji ?? "");
      setDate(initial.date);
      setPaidBy(initial.paid_by ?? "");
    } else {
      setKind("expense");
      setAmount("");
      setCategory("Outros");
      setDescription("");
      setEmoji("");
      setDate(defaultDate ?? todayISO());
      setPaidBy(meId);
    }
  }, [open, initial, meId, defaultDate]);

  if (!open) return null;
  const categoriesFor = (k: Kind): readonly string[] => (k === "income" ? income : expense);
  const cats = categoriesFor(kind);

  function applyEntry(e: { kind: Kind; amount: number | null; description: string; category: string; date: string }) {
    setKind(e.kind);
    setAmount(moneyFromNumber(e.amount));
    setCategory(e.category);
    setDescription(e.description);
    setDate(e.date);
  }

  function interpret(text: string) {
    const e = parseEntry(text);
    applyEntry(e);
    setMsg(e.amount ? null : "Não achei o valor. Preencha abaixo.");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!value) return setMsg("Informe um valor maior que zero.");
    start(async () => {
      const r = await saveTransaction({ id: initial?.id, kind, amount: value, category, description, date, paid_by: paidBy || null, emoji });
      if (r.ok) onClose();
      else setMsg(r.error);
    });
  }

  async function remove() {
    if (!initial || !(await confirm({ title: "Excluir este lançamento?", body: "Essa ação não pode ser desfeita.", emoji: "💸" }))) return;
    start(async () => {
      const r = await deleteTransaction(initial.id);
      if (r.ok) onClose();
      else setMsg(r.error);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="sheet"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{initial ? "Editar lançamento" : "Novo lançamento"}</h2>
          <button type="button" className="btn-ghost" onClick={onClose}>Fechar</button>
        </div>

        {!initial && (
          <div className="mb-4 rounded-2xl bg-wash p-3">
            <label className="label">
              <svg style={{ display: "inline", verticalAlign: "-2px", marginRight: 6 }} width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="text-warn"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>
              Atalho: escreva e preenche sozinho
            </label>
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <EmojiField value={emoji} onChange={setEmoji} name="" placeholder={emojiFor(category)}>
                  <input
                    className="input h-full"
                    placeholder="mercado 85,90 ontem"
                    value={quick}
                    onChange={(e) => setQuick(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (quick.trim()) interpret(quick);
                      }
                    }}
                  />
                </EmojiField>
              </div>
              <button type="button" className="btn" disabled={!quick.trim()} onClick={() => interpret(quick)}>OK</button>
            </div>
          </div>
        )}

        <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-wash p-1">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => { setKind(k); setCategory(categoriesFor(k).includes(category) ? category : k === "income" ? "Salário" : "Outros"); }}
              className={`rounded-lg py-2 font-semibold ${kind === k ? "bg-surface text-ink shadow-sm" : "text-mute hover:bg-surface/60 hover:text-ink"} transition`}
            >
              {k === "expense" ? "Despesa" : "Receita"}
            </button>
          ))}
        </div>

        <div className="grid gap-3">
          <div>
            <label className="label">Valor (R$)</label>
            <MoneyInput className="input text-2xl font-bold" value={amount} onChange={setAmount} />
          </div>
          <div>
            <label className="label">Descrição</label>
            <EmojiField value={emoji} onChange={setEmoji} name="" placeholder={emojiFor(category)}>
              <CapInput className="input h-full" value={description} onChange={setDescription} maxLength={200} placeholder="Ex.: Mercado da semana" />
            </EmojiField>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
            <div>
              <label className="label">Categoria</label>
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {cats.map((c) => <option key={c} value={c}>{emojiFor(c)} {c}</option>)}
              </select>
              {kind === "expense" && <button type="button" className="mt-1.5 text-sm font-semibold text-cobalt" onClick={() => setNewCat(true)}>+ Nova categoria</button>}
            </div>
            <div>
              <label className="label">Data</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="label">{kind === "income" ? "Quem recebeu" : "Quem pagou"}</label>
            <select className="input" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              <option value="">Casal (juntos)</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
        </div>

        {newCat && <CategorySheet onClose={() => setNewCat(false)} onSaved={(n) => setCategory(n)} />}
        {msg && <p className="mt-3 rounded-lg bg-wash p-2 text-sm text-warn">{msg}</p>}

        <div className="mt-4 flex gap-2">
          {initial && <button type="button" className="btn-ghost !text-neg" onClick={remove} disabled={pending}>Excluir</button>}
          <button className="btn flex-1" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </div>
  );
}

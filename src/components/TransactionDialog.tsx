"use client";
import { useEffect, useState, useTransition } from "react";
import { saveTransaction, deleteTransaction } from "@/app/actions";
import { categoriesFor, type Kind } from "@/lib/categories";
import { parseAmount, parseEntry } from "@/lib/parse";
import { todayISO } from "@/lib/format";
import type { Profile, Transaction } from "@/lib/types";

type Props = {
  open: boolean;
  onClose: () => void;
  members: Pick<Profile, "id" | "name">[];
  meId: string;
  initial?: Transaction | null;
};

export default function TransactionDialog({ open, onClose, members, meId, initial }: Props) {
  const [kind, setKind] = useState<Kind>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Outros");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [paidBy, setPaidBy] = useState<string>(meId);
  const [quick, setQuick] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!open) return;
    setMsg(null);
    setQuick("");
    if (initial) {
      setKind(initial.kind);
      setAmount(String(initial.amount).replace(".", ","));
      setCategory(initial.category);
      setDescription(initial.description);
      setDate(initial.date);
      setPaidBy(initial.paid_by ?? meId);
    } else {
      setKind("expense");
      setAmount("");
      setCategory("Outros");
      setDescription("");
      setDate(todayISO());
      setPaidBy(meId);
    }
  }, [open, initial, meId]);

  if (!open) return null;
  const cats = categoriesFor(kind);

  function applyEntry(e: { kind: Kind; amount: number | null; description: string; category: string; date: string }) {
    setKind(e.kind);
    setAmount(e.amount ? String(e.amount).replace(".", ",") : "");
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
      const r = await saveTransaction({ id: initial?.id, kind, amount: value, category, description, date, paid_by: paidBy || null });
      if (r.ok) onClose();
      else setMsg(r.error);
    });
  }

  function remove() {
    if (!initial || !confirm("Excluir este lançamento?")) return;
    start(async () => {
      const r = await deleteTransaction(initial.id);
      if (r.ok) onClose();
      else setMsg(r.error);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 sm:rounded-3xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-violet-900">{initial ? "Editar lançamento" : "Novo lançamento"}</h2>
          <button type="button" className="btn-ghost" onClick={onClose}>Fechar</button>
        </div>

        {!initial && (
          <div className="mb-4 rounded-2xl bg-soft p-3">
            <label className="label">⚡ Atalho: escreva e preenche sozinho</label>
            <div className="flex gap-2">
              <input
                className="input"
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
              <button type="button" className="btn" disabled={!quick.trim()} onClick={() => interpret(quick)}>OK</button>
            </div>
          </div>
        )}

        <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-soft p-1">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => { setKind(k); setCategory(categoriesFor(k).includes(category) ? category : k === "income" ? "Salário" : "Outros"); }}
              className={`rounded-lg py-2 font-semibold ${kind === k ? "bg-white text-brand shadow-sm" : "text-violet-900/50"}`}
            >
              {k === "expense" ? "Despesa" : "Receita"}
            </button>
          ))}
        </div>

        <div className="grid gap-3">
          <div>
            <label className="label">Valor (R$)</label>
            <input className="input text-2xl font-bold" inputMode="decimal" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <label className="label">Descrição</label>
            <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} placeholder="Ex.: Mercado da semana" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Categoria</label>
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {cats.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Data</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="label">{kind === "income" ? "Quem recebeu" : "Quem pagou"}</label>
            <select className="input" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
        </div>

        {msg && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{msg}</p>}

        <div className="mt-4 flex gap-2">
          {initial && <button type="button" className="btn-ghost text-red-600" onClick={remove} disabled={pending}>Excluir</button>}
          <button className="btn flex-1" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </div>
  );
}

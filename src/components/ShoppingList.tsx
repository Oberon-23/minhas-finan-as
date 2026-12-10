"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveTransaction } from "@/app/actions";
import { brl, capFirst, todayISO } from "@/lib/format";
import { parseAmount } from "@/lib/parse";
import { MoneyInput } from "./Fields";
import { useConfirm } from "./Confirm";
import type { Profile } from "@/lib/types";

type Item = { id: string; name: string; price: number | null; checked: boolean };
const KEY = "cc-list-v1";
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));

export default function ShoppingList({ members, meId }: { members: Pick<Profile, "id" | "name">[]; meId: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [showPrice, setShowPrice] = useState(false);
  const [finish, setFinish] = useState(false);
  const [total, setTotal] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw)); } catch { /* sem storage */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* sem storage */ }
  }, [items, ready]);

  const todo = useMemo(() => items.filter((i) => !i.checked), [items]);
  const cart = useMemo(() => items.filter((i) => i.checked), [items]);
  const cartSum = cart.reduce((s, i) => s + (i.price ?? 0), 0);

  const add = () => {
    const n = capFirst(name.trim().slice(0, 60));
    if (!n) return;
    setItems((l) => [{ id: uid(), name: n, price: showPrice ? parseAmount(price) ?? null : null, checked: false }, ...l]);
    setName(""); setPrice(""); setDone(null);
    input.current?.focus();
  };
  const toggle = (id: string) => setItems((l) => l.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  const remove = (id: string) => setItems((l) => l.filter((i) => i.id !== id));

  const openFinish = () => { setTotal(cartSum > 0 ? String(Math.round(cartSum * 100)) : ""); setPaidBy(meId); setMsg(null); setFinish(true); };
  const clearAll = async () => {
    const ok = await confirm({ title: "Limpar a lista?", body: "Todos os itens saem da lista. Isso não cria nenhum lançamento.", emoji: "🧹", tone: "warn", confirmLabel: "Limpar" });
    if (ok) { setItems([]); setDone(null); }
  };

  const launch = () =>
    start(async () => {
      const value = parseAmount(total);
      if (!value) return setMsg("Informe o total da compra.");
      const r = await saveTransaction({ kind: "expense", amount: value, category: "Mercado", description: "Compra do mercado", date: todayISO(), paid_by: paidBy === "casal" ? null : paidBy, emoji: "🛒" });
      if (!r.ok) return setMsg(r.error);
      setItems((l) => l.filter((i) => !i.checked));
      setFinish(false);
      setDone(value);
    });

  const row = (i: Item) => (
    <li key={i.id} className="flex items-center gap-3 px-3 py-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={i.checked}
        aria-label={`${i.checked ? "Desmarcar" : "Marcar"} ${i.name}`}
        onClick={() => toggle(i.id)}
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${i.checked ? "border-pos bg-pos text-white" : "border-mute/50 bg-surface hover:border-ink"}`}
      >
        {i.checked && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7" /></svg>}
      </button>
      <button type="button" onClick={() => toggle(i.id)} className={`min-w-0 flex-1 text-left transition ${i.checked ? "text-mute line-through" : ""}`}>
        <span className="block truncate font-semibold">{i.name}</span>
      </button>
      {i.price ? <span className="display shrink-0 whitespace-nowrap text-sm font-bold text-mute">{brl(i.price)}</span> : null}
      <button type="button" aria-label={`Remover ${i.name}`} onClick={() => remove(i.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute transition hover:bg-wash hover:text-neg">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </li>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 pb-28">
      <div>
        <h1 className="display text-3xl font-extrabold md:text-4xl">Lista de compras</h1>
        <p className="mt-1 text-sm text-mute">{ready && items.length > 0 ? `${cart.length} de ${items.length} no carrinho` : "Anote o que falta e marque no mercado."}</p>
      </div>

      <form data-tour="lista-add" className="card grid gap-2 p-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <div className="flex gap-2">
          <input ref={input} className="input min-w-0 flex-1" placeholder="Adicionar item" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="off" enterKeyHint="done" aria-label="Novo item" />
          <button className="btn shrink-0 px-5" type="submit" disabled={!name.trim()}>Adicionar</button>
        </div>
        {showPrice ? (
          <MoneyInput className="input" placeholder="Preço estimado (opcional)" value={price} onChange={setPrice} aria-label="Preço estimado" />
        ) : (
          <button type="button" className="btn-ghost -ml-1 justify-self-start px-2 text-sm" onClick={() => setShowPrice(true)}>+ Preço estimado</button>
        )}
      </form>

      {done !== null && (
        <p className="rounded-2xl bg-pos/15 px-4 py-3 text-sm font-medium text-ink" role="status">
          ✅ Compra de <b>{brl(done)}</b> lançada em <Link href="/transacoes" className="font-semibold text-cobalt underline underline-offset-2">Lançamentos</Link>.
        </p>
      )}

      {ready && items.length === 0 && (
        <div className="card p-6 text-center text-mute">
          <p className="text-3xl" aria-hidden>🛒</p>
          <p className="mt-2 font-semibold text-ink">A lista está vazia</p>
          <p className="mt-1 text-sm">Anote o primeiro item acima.</p>
        </div>
      )}

      {todo.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-lg font-bold">Falta comprar <span className="ml-1 rounded-full bg-sun-soft px-2 py-0.5 text-sm font-semibold text-sun-ink">{todo.length}</span></h2>
          <ul className="card divide-y divide-line p-0">{todo.map(row)}</ul>
        </section>
      )}

      {cart.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-baseline justify-between px-1 text-lg font-bold">
            <span>No carrinho <span className="ml-1 rounded-full bg-pos/15 px-2 py-0.5 text-sm font-semibold text-pos">{cart.length}</span></span>
            {cartSum > 0 && <span className="text-sm font-medium text-mute">{brl(cartSum)}</span>}
          </h2>
          <ul className="card divide-y divide-line p-0">{cart.map(row)}</ul>
        </section>
      )}

      {items.length > 0 && <button className="btn-ghost justify-self-center text-sm !text-neg" onClick={clearAll}>Limpar lista</button>}

      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-30 px-4 md:bottom-6 md:left-[15rem] md:px-8">
          <button data-tour="lista-finalizar" className="btn mx-auto w-full max-w-md justify-center py-3.5 text-base shadow-[0_8px_24px_-6px_rgba(20,22,28,.5)]" onClick={openFinish}>
            🛒 Finalizar compra ({cart.length})
          </button>
        </div>
      )}

      {finish && (
        <div className="fixed inset-0 z-[65] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setFinish(false)}>
          <form role="dialog" aria-modal="true" aria-label="Finalizar compra" className="sheet rise" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); launch(); }}>
            <h2 className="display text-xl font-bold">Finalizar compra</h2>
            <p className="mt-1 text-sm text-mute">Vira uma despesa de Mercado em Lançamentos e os itens do carrinho saem da lista.</p>
            <label className="label mt-4">Total pago</label>
            <MoneyInput className="input" placeholder="R$ 0,00" value={total} onChange={setTotal} autoFocus aria-label="Total pago" />
            {cartSum > 0 && <p className="mt-1 text-xs text-mute">Soma dos preços anotados: {brl(cartSum)}. Ajuste se o total da nota for diferente.</p>}
            <label className="label mt-3">Quem pagou</label>
            <select className="input" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              <option value="casal">Casal (juntos)</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            {msg && <p className="mt-3 rounded-lg bg-wash p-2 text-sm text-warn">{msg}</p>}
            <div className="mt-5 flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => setFinish(false)}>Cancelar</button>
              <button className="btn flex-1" disabled={pending}>{pending ? "Lançando…" : "Lançar despesa"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

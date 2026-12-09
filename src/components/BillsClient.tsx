"use client";
import { useState, useTransition } from "react";
import { deleteBill, payBill, saveBill, seedDefaultBills, unpayBill } from "@/app/actions";
import { EXPENSE_CATEGORIES } from "@/lib/categories";
import { brl, todayISO } from "@/lib/format";
import { parseAmount } from "@/lib/parse";
import type { Bill, Profile } from "@/lib/types";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type Row = { bill: Bill; paid: boolean; applies: boolean };

export default function BillsClient({
  rows,
  month,
  members,
  meId,
  empty,
}: {
  rows: Row[];
  month: string;
  members: Pick<Profile, "id" | "name">[];
  meId: string;
  empty: boolean;
}) {
  const [editing, setEditing] = useState<Partial<Bill> | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payer, setPayer] = useState(meId);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const today = todayISO();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg(null);
        after?.();
      } else setMsg(r.error ?? "Algo deu errado.");
    });

  const applicable = rows.filter((r) => r.applies);
  const total = applicable.reduce((s, r) => s + r.bill.amount, 0);
  const paidTotal = applicable.filter((r) => r.paid).reduce((s, r) => s + r.bill.amount, 0);

  return (
    <div className="grid gap-3">
      {empty && (
        <div className="card text-center">
          <p className="mb-3 text-sm text-violet-900/70">Cadastre as contas fixas da casa (aluguel, condomínio, IPTU, água, luz, gás, internet) para acompanhar vencimentos.</p>
          <button className="btn" disabled={pending} onClick={() => run(seedDefaultBills)}>Adicionar contas padrão</button>
        </div>
      )}

      {!empty && (
        <div className="card flex justify-between text-sm">
          <span>Previsto no mês: <b>{brl(total)}</b></span>
          <span>Já pago: <b className="text-emerald-700">{brl(paidTotal)}</b></span>
        </div>
      )}

      {msg && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{msg}</p>}

      <ul className="grid gap-2">
        {rows.map(({ bill, paid, applies }) => {
          const due = `${month}-${String(bill.due_day).padStart(2, "0")}`;
          const overdue = applies && !paid && due < today;
          return (
            <li key={bill.id} className={`card ${!applies ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{bill.name}</p>
                  <p className="text-xs text-violet-900/60">
                    {bill.cadence === "annual" ? `Anual (${MONTHS[(bill.annual_month ?? 1) - 1]})` : "Mensal"} · vence dia {bill.due_day}
                    {!applies && " · não vence neste mês"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{bill.amount ? brl(bill.amount) : <span className="text-xs font-normal text-violet-900/40">sem valor</span>}</p>
                  {applies && (
                    <span className={`text-xs font-semibold ${paid ? "text-emerald-700" : overdue ? "text-red-600" : "text-amber-700"}`}>
                      {paid ? "✓ Paga" : overdue ? "Atrasada" : "A pagar"}
                    </span>
                  )}
                </div>
              </div>

              {paying === bill.id ? (
                <div className="mt-3 grid gap-2 rounded-xl bg-soft p-3">
                  <input className="input" inputMode="decimal" placeholder="Valor pago" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} autoFocus />
                  <select className="input" value={payer} onChange={(e) => setPayer(e.target.value)}>
                    {members.map((m) => <option key={m.id} value={m.id}>Pago por {m.name}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button className="btn-ghost" onClick={() => setPaying(null)}>Cancelar</button>
                    <button
                      className="btn flex-1"
                      disabled={pending}
                      onClick={() => {
                        const v = parseAmount(payAmount);
                        if (!v) return setMsg("Informe o valor pago.");
                        run(() => payBill(bill.id, month, v, payer), () => setPaying(null));
                      }}
                    >
                      Confirmar pagamento
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex gap-1">
                  {applies && !paid && (
                    <button className="btn-ghost text-sm" onClick={() => { setPaying(bill.id); setPayAmount(bill.amount ? String(bill.amount).replace(".", ",") : ""); setPayer(meId); }}>
                      Marcar como paga
                    </button>
                  )}
                  {applies && paid && (
                    <button className="btn-ghost text-sm" disabled={pending} onClick={() => confirm("Desfazer o pagamento e excluir o lançamento?") && run(() => unpayBill(bill.id, month))}>
                      Desfazer
                    </button>
                  )}
                  <button className="btn-ghost text-sm" onClick={() => setEditing(bill)}>Editar</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <button className="btn" onClick={() => setEditing({ cadence: "monthly", due_day: 10, category: "Contas da casa", amount: 0 })}>+ Nova conta</button>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setEditing(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const cadence = f.get("cadence") === "annual" ? "annual" : "monthly";
              run(
                () =>
                  saveBill({
                    id: editing.id,
                    name: String(f.get("name") ?? ""),
                    amount: parseAmount(String(f.get("amount") ?? "")) ?? 0,
                    due_day: Number(f.get("due_day")),
                    cadence,
                    annual_month: cadence === "annual" ? Number(f.get("annual_month")) : null,
                    category: String(f.get("category")),
                  }),
                () => setEditing(null),
              );
            }}
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 sm:rounded-3xl"
          >
            <h2 className="mb-3 text-lg font-bold text-violet-900">{editing.id ? "Editar conta" : "Nova conta"}</h2>
            <div className="grid gap-3">
              <div><label className="label">Nome</label><input className="input" name="name" defaultValue={editing.name ?? ""} required maxLength={80} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Valor (R$)</label><input className="input" name="amount" inputMode="decimal" defaultValue={editing.amount ? String(editing.amount).replace(".", ",") : ""} placeholder="0,00" /></div>
                <div><label className="label">Vence dia</label><input className="input" name="due_day" type="number" min={1} max={31} defaultValue={editing.due_day ?? 10} required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Cobrança</label>
                  <select className="input" name="cadence" defaultValue={editing.cadence ?? "monthly"}>
                    <option value="monthly">Mensal</option>
                    <option value="annual">Anual</option>
                  </select>
                </div>
                <div>
                  <label className="label">Mês (se anual)</label>
                  <select className="input" name="annual_month" defaultValue={editing.annual_month ?? 1}>
                    {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Categoria</label>
                <select className="input" name="category" defaultValue={editing.category ?? "Contas da casa"}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            {msg && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{msg}</p>}
            <div className="mt-4 flex gap-2">
              {editing.id && (
                <button type="button" className="btn-ghost text-red-600" disabled={pending} onClick={() => confirm("Excluir esta conta?") && run(() => deleteBill(editing.id!), () => setEditing(null))}>
                  Excluir
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn flex-1" disabled={pending}>Salvar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

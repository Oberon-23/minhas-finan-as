"use client";
import { useState, useTransition } from "react";
import { saveFixedIncome } from "@/app/actions";
import { brl } from "@/lib/format";
import { sumExpression } from "@/lib/sum";
import { useConfirm } from "./Confirm";

type Kind = "salary" | "benefit";
const ROWS: { kind: Kind; emoji: string; title: string; hint: string }[] = [
  { kind: "salary", emoji: "💼", title: "Salário do casal", hint: "A soma dos salários dos dois, todo mês." },
  { kind: "benefit", emoji: "🍽️", title: "VA / VR", hint: "Vale alimentação ou refeição dos dois, somado." },
];

export default function FixedIncome({ salary, benefit }: { salary: number; benefit: number }) {
  const [editing, setEditing] = useState<Kind | null>(null);
  const [val, setVal] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const values: Record<Kind, number> = { salary, benefit };
  const total = sumExpression(val);
  const confirm = useConfirm();

  const clear = async (r: (typeof ROWS)[number]) => {
    const ok = await confirm({ title: `Limpar ${r.title}?`, body: "O valor volta para R$ 0,00 e sai do Resumo. Você pode definir de novo quando quiser.", emoji: r.emoji, tone: "warn", confirmLabel: "Limpar" });
    if (!ok) return;
    start(async () => {
      const res = await saveFixedIncome(r.kind, 0);
      if (!res.ok) setMsg(res.error);
    });
  };

  const save = (kind: Kind) =>
    start(async () => {
      const v = val.trim() === "" ? 0 : sumExpression(val);
      if (v === null || v < 0) return setMsg("Não entendi essa conta. Use números separados por +, como 3982 + 4414.");
      const r = await saveFixedIncome(kind, v);
      if (r.ok) { setMsg(null); setEditing(null); } else setMsg(r.error);
    });

  return (
    <section data-tour="renda-fixa" className="card p-4">
      <h2 className="text-lg font-semibold">Renda fixa do mês</h2>
      <p className="text-sm text-mute">Vale para todos os meses e já entra no Resumo.</p>
      <ul className="mt-3 grid gap-2">
        {ROWS.map((r) => (
          <li key={r.kind} className="rounded-xl bg-wash p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-semibold">{r.emoji} {r.title}</span>
                <span className="block text-xs text-mute">{r.hint}</span>
              </span>
              <b className="display shrink-0 whitespace-nowrap text-lg">{brl(values[r.kind])}</b>
            </div>
            {editing === r.kind ? (
              <div className="mt-2 grid gap-2">
                <div className="flex gap-2">
                  <input className="input min-w-0 flex-1" placeholder="3982 + 4414" value={val} onChange={(e) => setVal(e.target.value)} autoFocus aria-label={r.title} autoComplete="off" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(r.kind); } }} />
                  <button type="button" className="btn-ghost shrink-0 !bg-surface px-4 text-lg font-semibold hover:!bg-line" aria-label="Somar outro valor" onClick={() => setVal((v) => (v.trim() && !/[+-]\s*$/.test(v) ? `${v.trim()} + ` : v))}>+</button>
                  <button type="button" className="btn-ghost shrink-0 !bg-surface px-3 text-sm font-semibold !text-neg hover:!bg-neg/15" disabled={val === ""} onClick={() => setVal("")}>Limpar</button>
                </div>
                <p className="text-sm text-mute">
                  {val.trim() === "" ? "Some os valores dos dois com +. Salvar vazio zera o valor." : total === null ? "Continue digitando…" : <>Total: <b className="text-ink">{brl(total)}</b></>}
                </p>
                <div className="flex gap-2">
                  <button className="btn-ghost" disabled={pending} onClick={() => setEditing(null)}>Cancelar</button>
                  <button className="btn flex-1" disabled={pending} onClick={() => save(r.kind)}>Salvar</button>
                </div>
              </div>
            ) : (
              <div className="-ml-3 mt-1 flex flex-wrap gap-1">
                <button className="btn-ghost px-2 text-sm" onClick={() => { setVal(values[r.kind] > 0 ? String(values[r.kind]).replace(".", ",") : ""); setMsg(null); setEditing(r.kind); }}>
                  {values[r.kind] > 0 ? "Editar valor" : "Definir valor"}
                </button>
                {values[r.kind] > 0 && <button className="btn-ghost px-2 text-sm !text-neg" disabled={pending} onClick={() => clear(r)}>Limpar</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      {msg && <p className="mt-2 rounded-lg bg-surface p-2 text-sm text-warn">{msg}</p>}
    </section>
  );
}

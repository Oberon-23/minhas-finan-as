"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { brl, monthLabel, monthShort } from "@/lib/format";

export type MonthPoint = { key: string; income: number; expense: number };

/** Gastos por mês (barra) com a renda marcada por um traço. */
export function Bars({ data, current }: { data: MonthPoint[]; current: string }) {
  const router = useRouter();
  const [busy, go] = useTransition();
  const open = (key: string) => go(() => router.push(`/?m=${key}`, { scroll: false }));
  const sel = data.find((d) => d.key === current);
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const W = 320, base = 116, top = 14, bw = 30, gap = W / data.length;
  const h = (v: number) => (v / max) * (base - top);
  return (
    <>
    <svg viewBox={`0 0 ${W} 138`} className={`w-full transition-opacity ${busy ? "opacity-60" : ""}`} role="group" aria-label="Gastos e renda dos últimos 6 meses. Escolha um mês para abrir.">
      {[0.5, 1].map((f) => (
        <line key={f} x1="0" x2={W} y1={base - f * (base - top)} y2={base - f * (base - top)} stroke="var(--color-line)" strokeDasharray="2 4" />
      ))}
      {data.map((d, i) => {
        const x = i * gap + gap / 2;
        const on = d.key === current;
        return (
          <g key={d.key} role="button" tabIndex={0} aria-label={`Abrir ${monthLabel(d.key)}`} aria-pressed={on} className="group cursor-pointer outline-none"
            onClick={() => open(d.key)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(d.key); } }}>
            <rect x={x - gap / 2 + 2} y="0" width={gap - 4} height="138" rx="10" fill="var(--color-wash)" className="opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100" />
            <rect x={x - bw / 2} y={base - h(d.expense)} width={bw} height={Math.max(h(d.expense), 1)} rx="6" fill={on ? "var(--color-ink)" : "var(--color-mute)"} fillOpacity={on ? 1 : 0.35} className="transition group-hover:[fill-opacity:.7]">
              <title>{`Gastos: ${brl(d.expense)}`}</title>
            </rect>
            {d.income > 0 && (
              <rect x={x - bw / 2 - 4} y={base - h(d.income) - 1.5} width={bw + 8} height="3" rx="1.5" fill="var(--color-pos)">
                <title>{`Renda: ${brl(d.income)}`}</title>
              </rect>
            )}
            <text x={x} y="132" textAnchor="middle" fontSize="10" fontWeight={on ? 700 : 500} fill={on ? "var(--color-ink)" : "var(--color-mute)"}>{monthShort(d.key)}</text>
          </g>
        );
      })}
    </svg>
    {sel && (
      <p className="mt-1 text-center text-sm text-mute">
        {monthLabel(sel.key)}: gastos <b className="text-ink">{brl(sel.expense)}</b> · renda <b className="text-pos">{brl(sel.income)}</b>
      </p>
    )}
    </>
  );
}

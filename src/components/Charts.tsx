"use client";
import { brl, monthShort } from "@/lib/format";

export type MonthPoint = { key: string; income: number; expense: number };

/** Gastos por mês (barra) com a renda marcada por um traço. */
export function Bars({ data, current }: { data: MonthPoint[]; current: string }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const W = 320, base = 116, top = 14, bw = 30, gap = W / data.length;
  const h = (v: number) => (v / max) * (base - top);
  return (
    <svg viewBox={`0 0 ${W} 138`} className="w-full" role="img" aria-label="Gastos e renda dos últimos 6 meses">
      {[0.5, 1].map((f) => (
        <line key={f} x1="0" x2={W} y1={base - f * (base - top)} y2={base - f * (base - top)} stroke="var(--color-line)" strokeDasharray="2 4" />
      ))}
      {data.map((d, i) => {
        const x = i * gap + gap / 2;
        const on = d.key === current;
        return (
          <g key={d.key}>
            <rect x={x - bw / 2} y={base - h(d.expense)} width={bw} height={Math.max(h(d.expense), 1)} rx="6" fill={on ? "var(--color-ink)" : "var(--color-line)"}>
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
  );
}

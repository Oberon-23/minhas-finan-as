"use client";
import { brl, monthShort } from "@/lib/format";

export type Slice = { label: string; value: number; color: string };

export function Donut({
  data,
  selected,
  onSelect,
  center,
}: {
  data: Slice[];
  selected: string | null;
  onSelect: (label: string | null) => void;
  center: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = 44;
  const C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg viewBox="0 0 120 120" className="mx-auto w-full max-w-[220px]" role="img" aria-label="Gastos por categoria">
      <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="16" />
      {total > 0 &&
        data.map((d) => {
          const len = (d.value / total) * C;
          const el = (
            <circle
              key={d.label}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={selected === d.label ? 20 : 16}
              strokeDasharray={`${Math.max(len - 1, 0)} ${C - Math.max(len - 1, 0)}`}
              strokeDashoffset={-acc}
              transform="rotate(-90 60 60)"
              opacity={selected && selected !== d.label ? 0.3 : 1}
              style={{ cursor: "pointer", transition: "all .2s" }}
              onClick={() => onSelect(selected === d.label ? null : d.label)}
            >
              <title>{`${d.label}: ${brl(d.value)}`}</title>
            </circle>
          );
          acc += len;
          return el;
        })}
      <text x="60" y="57" textAnchor="middle" fontSize="7" fill="currentColor" opacity="0.6">{selected ?? "Gastos"}</text>
      <text x="60" y="68" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="currentColor">{center}</text>
    </svg>
  );
}

export type MonthPoint = { key: string; income: number; expense: number };

export function Bars({ data, current }: { data: MonthPoint[]; current: string }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const W = 300, H = 130, base = 110, bw = 14, gap = W / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Receitas e gastos dos últimos meses">
      <line x1="0" x2={W} y1={base} y2={base} stroke="currentColor" strokeOpacity="0.15" />
      {data.map((d, i) => {
        const x = i * gap + gap / 2;
        const hi = (d.income / max) * 90;
        const he = (d.expense / max) * 90;
        const on = d.key === current;
        return (
          <g key={d.key} opacity={on ? 1 : 0.55}>
            <rect x={x - bw - 1} y={base - hi} width={bw} height={hi} rx="3" fill="#10b981"><title>{`Receitas: ${brl(d.income)}`}</title></rect>
            <rect x={x + 1} y={base - he} width={bw} height={he} rx="3" fill="#7c3aed"><title>{`Gastos: ${brl(d.expense)}`}</title></rect>
            <text x={x} y={base + 13} textAnchor="middle" fontSize="9" fontWeight={on ? 700 : 400} fill="currentColor">{monthShort(d.key)}</text>
          </g>
        );
      })}
    </svg>
  );
}

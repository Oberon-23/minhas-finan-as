import Link from "next/link";
import { monthLabel, shiftMonth } from "@/lib/format";

export default function MonthNav({ month, base }: { month: string; base: string }) {
  const q = (m: string) => `${base}?m=${m}`;
  return (
    <div className="flex items-center justify-between">
      <Link href={q(shiftMonth(month, -1))} className="btn-ghost text-xl" aria-label="Mês anterior">‹</Link>
      <h1 className="text-lg font-bold text-violet-900">{monthLabel(month)}</h1>
      <Link href={q(shiftMonth(month, 1))} className="btn-ghost text-xl" aria-label="Próximo mês">›</Link>
    </div>
  );
}

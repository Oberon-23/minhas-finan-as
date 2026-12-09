import Link from "next/link";
import { monthLabel, shiftMonth } from "@/lib/format";

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden><path d="m9 6 6 6-6 6" /></svg>
);

export default function MonthNav({ month, base }: { month: string; base: string }) {
  const q = (m: string) => `${base}?m=${m}`;
  const [name, year] = monthLabel(month).split(" de ");
  const btn = "grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink transition hover:bg-wash";
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-1">
      <h1 className="min-w-0 font-display text-[clamp(1.75rem,9vw,2.25rem)] font-extrabold leading-none md:text-5xl">
        {name} <span className="font-medium text-mute">{year}</span>
      </h1>
      <div className="flex gap-2">
        <Link href={q(shiftMonth(month, -1))} scroll={false} className={btn} aria-label="Mês anterior"><Arrow flip /></Link>
        <Link href={q(shiftMonth(month, 1))} scroll={false} className={btn} aria-label="Próximo mês"><Arrow /></Link>
      </div>
    </div>
  );
}

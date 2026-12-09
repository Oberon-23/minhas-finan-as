"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ThemeToggle from "./ThemeToggle";

const ITEMS = [
  { href: "/", label: "Resumo", icon: "📊" },
  { href: "/transacoes", label: "Lançamentos", icon: "🧾" },
  { href: "/contas", label: "Contas", icon: "🏠" },
  { href: "/orcamento", label: "Orçamento", icon: "🎯" },
];

function useItems() {
  const path = usePathname();
  const m = useSearchParams().get("m");
  return ITEMS.map((i) => ({
    ...i,
    active: i.href === "/" ? path === "/" : path.startsWith(i.href),
    to: m ? `${i.href}?m=${m}` : i.href,
  }));
}

function Bottom() {
  return (
    <>
      {useItems().map((i) => (
        <Link key={i.href} href={i.to} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${i.active ? "font-bold text-brand" : "text-violet-900/50"}`}>
          <span className="text-xl">{i.icon}</span>
          {i.label}
        </Link>
      ))}
    </>
  );
}

function Side() {
  return (
    <>
      {useItems().map((i) => (
        <Link key={i.href} href={i.to} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium ${i.active ? "bg-soft text-brand" : "text-violet-900/60 hover:bg-soft"}`}>
          <span className="text-lg">{i.icon}</span>
          {i.label}
        </Link>
      ))}
    </>
  );
}

export default function Nav() {
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-violet-100 bg-white/95 backdrop-blur md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex max-w-md">
          <Suspense fallback={null}><Bottom /></Suspense>
        </div>
      </nav>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-violet-100 bg-white p-4 md:flex">
        <div className="mb-6 flex items-center gap-2 px-2 text-lg font-bold text-violet-900"><span className="text-2xl">🏡</span> Casal Finanças</div>
        <nav className="grid gap-1"><Suspense fallback={null}><Side /></Suspense></nav>
        <div className="mt-auto"><ThemeToggle /></div>
      </aside>
    </>
  );
}

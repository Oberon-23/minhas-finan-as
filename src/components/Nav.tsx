"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";
import { TourLink } from "./Tour";
import { IconBill, IconCalendar, IconCart, IconHome, IconList, IconSave, IconTarget } from "./Icons";

const ITEMS = [
  { href: "/", label: "Resumo", Icon: IconHome },
  { href: "/transacoes", label: "Lançamentos", short: "Lançam.", Icon: IconList },
  { href: "/contas", label: "Contas", Icon: IconBill },
  { href: "/guardar", label: "Guardar", Icon: IconSave },
  { href: "/orcamento", label: "Orçamento", short: "Orçam.", Icon: IconTarget },
  { href: "/calendario", label: "Calendário", short: "Calend.", Icon: IconCalendar },
  { href: "/lista", label: "Lista", Icon: IconCart },
];

const SLUG: Record<string, string> = { "/": "resumo", "/transacoes": "lancamentos", "/calendario": "calendario", "/contas": "contas", "/lista": "lista", "/guardar": "guardar", "/orcamento": "orcamento" };

function useItems() {
  const path = usePathname();
  const m = useSearchParams().get("m");
  const [go, setGo] = useState<string | null>(null);
  useEffect(() => setGo(null), [path]);
  return ITEMS.map((i) => ({
    ...i,
    go: () => setGo(i.href),
    active: go ? go === i.href : i.href === "/" ? path === "/" : path.startsWith(i.href),
    to: m ? `${i.href}?m=${m}` : i.href,
  }));
}

function Bottom() {
  return (
    <>
      {useItems().map(({ Icon, go, ...i }) => (
        <Fragment key={i.href}>
        {i.href === "/calendario" && <span aria-hidden className="mx-1 my-2 block w-px self-stretch bg-line" />}
        <Link href={i.to} onClick={go} data-tour={SLUG[i.href]} aria-current={i.active ? "page" : undefined} className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold max-[700px]:text-[10px] max-[350px]:text-[9px] ${i.active ? "text-ink" : "text-mute"}`}>
          <span className={`grid h-8 w-12 max-[350px]:w-10 place-items-center rounded-full transition ${i.active ? "bg-blush text-[#14161c]" : ""}`}><Icon /></span>
          <span className="max-[700px]:hidden">{i.label}</span><span className="hidden max-[700px]:inline">{i.short ?? i.label}</span>
        </Link>
        </Fragment>
      ))}
    </>
  );
}

function Side() {
  return (
    <>
      {useItems().map(({ Icon, go, ...i }) => (
        <Fragment key={i.href}>
        {i.href === "/calendario" && <hr aria-hidden className="mx-3 my-2 border-line" />}
        <Link href={i.to} onClick={go} data-tour={SLUG[i.href]} aria-current={i.active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition ${i.active ? "bg-ink text-surface" : "text-mute hover:bg-wash hover:text-ink"}`}>
          <Icon />
          {i.label}
        </Link>
        </Fragment>
      ))}
    </>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl" />
      <span className="whitespace-nowrap font-display text-lg font-extrabold leading-none tracking-tight min-[360px]:text-xl">contas casal</span>
    </span>
  );
}

export default function Nav() {
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex max-w-md">
          <Suspense fallback={null}><Bottom /></Suspense>
        </div>
      </nav>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface p-5 md:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-full.png" alt="Contas Casal" width={168} height={168} className="mx-auto mb-6 h-40 w-40 rounded-3xl" />
        <nav className="grid gap-1"><Suspense fallback={null}><Side /></Suspense></nav>
        <div className="mt-auto grid gap-3"><TourLink className="px-3" /><ThemeToggle /></div>
      </aside>
    </>
  );
}

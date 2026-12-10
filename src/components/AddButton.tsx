"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import TransactionDialog from "./TransactionDialog";
import { IconPlus } from "./Icons";
import type { Profile } from "@/lib/types";

export default function AddButton({ members, meId }: { members: Pick<Profile, "id" | "name">[]; meId: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  if (path === "/" || path.startsWith("/contas") || path.startsWith("/lista") || path.startsWith("/calendario") || path.startsWith("/orcamento")) return null;
  return (
    <>
      <button
        aria-label="Novo lançamento"
        data-tour="lancar"
        onClick={() => setOpen(true)}
        className="hov-lift fixed bottom-24 right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-ink pl-4 pr-5 font-semibold text-surface shadow-[0_8px_24px_-6px_rgba(20,22,28,.5)] transition active:scale-95 md:bottom-8 md:right-8"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-blush text-[#14161c]"><IconPlus /></span>
        Lançar
      </button>
      <TransactionDialog open={open} onClose={() => setOpen(false)} members={members} meId={meId} />
    </>
  );
}

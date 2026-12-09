"use client";
import { useState } from "react";
import TransactionDialog from "./TransactionDialog";
import { IconPlus } from "./Icons";
import type { Profile } from "@/lib/types";

export default function AddButton({ members, meId }: { members: Pick<Profile, "id" | "name">[]; meId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        aria-label="Novo lançamento"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-lime pl-4 pr-5 font-bold text-[#14161c] ring-4 ring-paper shadow-[0_10px_24px_-8px_rgba(20,22,28,.55)] transition active:scale-95 md:bottom-8 md:right-8"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#14161c] text-lime"><IconPlus /></span>
        Lançar
      </button>
      <TransactionDialog open={open} onClose={() => setOpen(false)} members={members} meId={meId} />
    </>
  );
}

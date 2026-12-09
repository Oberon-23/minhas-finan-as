"use client";
import { useState } from "react";
import TransactionDialog from "./TransactionDialog";
import type { Profile } from "@/lib/types";

export default function AddButton({ members, meId }: { members: Pick<Profile, "id" | "name">[]; meId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        aria-label="Novo lançamento"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-3xl text-white shadow-lg active:bg-brand-dark"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        +
      </button>
      <TransactionDialog open={open} onClose={() => setOpen(false)} members={members} meId={meId} />
    </>
  );
}

"use client";
import { useState, useTransition } from "react";
import { saveCategory } from "@/app/actions";
import { capFirst } from "@/lib/format";
import { CapInput } from "./Fields";
import { EmojiField, EmojiPicker } from "./EmojiPicker";

/** Cria (ou troca o emoji de) uma categoria. `initial` com nome = modo edição (nome fixo). */
export default function CategorySheet({ initial, onClose, onSaved }: { initial?: { name: string; emoji: string }; onClose: () => void; onSaved?: (name: string) => void }) {
  const editing = !!initial?.name;
  const [name, setName] = useState(initial?.name ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const r = await saveCategory(name, emoji);
      if (!r.ok) return setMsg(r.error);
      onSaved?.(capFirst(name.trim()));
      onClose();
    });

  return (
    <div className="fixed inset-0 z-[65] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={editing ? "Trocar emoji" : "Nova categoria"} onClick={(e) => e.stopPropagation()} className="sheet">
        <div className="mb-4 flex items-center gap-3">
          <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-blush text-3xl">{emoji || "➕"}</span>
          <h2 className="display text-xl font-bold">{editing ? `Emoji de ${initial!.name}` : "Nova categoria"}</h2>
        </div>

        {editing ? (
          <>
            <label className="label">Emoji</label>
            <EmojiPicker value={emoji} onPick={setEmoji} />
          </>
        ) : (
          <>
            <label className="label">Nome</label>
            <EmojiField value={emoji} onChange={setEmoji}>
              <CapInput className="input h-full" value={name} onChange={setName} maxLength={30} placeholder="Ex.: Pets, Presentes, Viagens" autoFocus />
            </EmojiField>
            {!emoji && <p className="mt-2 text-sm text-mute">Toque no 🙂 para escolher o emoji.</p>}
          </>
        )}

        {msg && <p className="mt-3 rounded-lg bg-wash p-2 text-sm text-neg">{msg}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn flex-1" disabled={pending || !emoji || (!editing && !name.trim())} onClick={save}>{editing ? "Salvar emoji" : "Criar categoria"}</button>
        </div>
      </div>
    </div>
  );
}

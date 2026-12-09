"use client";
import { useState, useTransition } from "react";
import { saveCategory } from "@/app/actions";
import { capFirst } from "@/lib/format";
import { CapInput } from "./Fields";

const GROUPS: { label: string; emojis: string[] }[] = [
  { label: "🐾 Pets", emojis: ["🐶", "🐱", "🐰", "🐹", "🐦", "🐠", "🐢", "🐴", "🐾", "🦴", "🐟", "🦜"] },
  { label: "🏠 Casa", emojis: ["🏠", "🛋️", "🛏️", "🧹", "🧺", "🪴", "🔧", "🛠️", "💡", "🚿", "🔑", "🪑"] },
  { label: "🍽️ Comida", emojis: ["🍕", "🍔", "🍎", "🥗", "🍰", "☕", "🍷", "🛒", "🍳", "🥖", "🍫", "🧁"] },
  { label: "🚗 Transporte", emojis: ["🚗", "🚌", "🚲", "🛵", "⛽", "✈️", "🚕", "🚆", "🅿️", "🧳"] },
  { label: "💊 Saúde", emojis: ["💊", "🩺", "🦷", "🧘", "🏃", "💆", "🩹", "👓", "🧠", "💪"] },
  { label: "🎉 Lazer", emojis: ["🎬", "🎮", "🎵", "🎉", "🏖️", "🎨", "📷", "🎁", "🎟️", "🎲", "⚽", "🍿"] },
  { label: "📚 Estudo", emojis: ["📚", "🎓", "💼", "💻", "✏️", "🖨️", "📱", "🎧", "🌐", "🧪"] },
  { label: "👶 Família", emojis: ["👶", "🧸", "🎒", "👗", "👟", "💄", "✂️", "🌸", "💍", "🎂", "🤝", "❤️"] },
  { label: "💰 Dinheiro", emojis: ["💰", "💳", "🏦", "📈", "🧾", "🎯", "🪙", "📦", "⭐", "🌱"] },
];

const firstGrapheme = (s: string) => {
  const t = s.trim();
  if (!t) return "";
  try {
    const seg = new (Intl as unknown as { Segmenter: new (l?: string, o?: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter("pt", { granularity: "grapheme" });
    for (const x of seg.segment(t)) return x.segment;
  } catch { /* sem Segmenter */ }
  return Array.from(t)[0] ?? "";
};

/** Cria (ou troca o emoji de) uma categoria. `initial` com nome = modo edição (nome fixo). */
export default function CategorySheet({ initial, onClose, onSaved }: { initial?: { name: string; emoji: string }; onClose: () => void; onSaved?: (name: string) => void }) {
  const editing = !!initial?.name;
  const [name, setName] = useState(initial?.name ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? "");
  const [tab, setTab] = useState(0);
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

        {!editing && (
          <div className="mb-4">
            <label className="label">Nome</label>
            <CapInput className="input" value={name} onChange={setName} maxLength={30} placeholder="Ex.: Pets, Presentes, Viagens" autoFocus />
          </div>
        )}

        <label className="label">Emoji</label>
        <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {GROUPS.map((g, i) => (
            <button key={g.label} type="button" className="chip shrink-0" data-on={tab === i} onClick={() => setTab(i)}>{g.label}</button>
          ))}
        </div>
        <div className="grid grid-cols-6 gap-1.5 min-[360px]:grid-cols-6">
          {GROUPS[tab].emojis.map((e) => (
            <button
              key={e}
              type="button"
              aria-label={`Escolher ${e}`}
              aria-pressed={emoji === e}
              onClick={() => setEmoji(e)}
              className={`grid aspect-square place-items-center rounded-xl text-2xl transition ${emoji === e ? "bg-ink ring-2 ring-ink" : "bg-wash hover:bg-line"}`}
            >
              {e}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <label className="label">Ou use outro emoji do seu teclado</label>
          <input className="input" placeholder="Toque e escolha um emoji" value="" onChange={(e) => { const g = firstGrapheme(e.target.value); if (g) setEmoji(g); }} aria-label="Outro emoji" />
        </div>

        {msg && <p className="mt-3 rounded-lg bg-wash p-2 text-sm text-neg">{msg}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn flex-1" disabled={pending || !emoji || (!editing && !name.trim())} onClick={save}>{editing ? "Salvar emoji" : "Criar categoria"}</button>
        </div>
      </div>
    </div>
  );
}

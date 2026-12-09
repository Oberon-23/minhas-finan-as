"use client";
import { useState } from "react";

export const GROUPS: { label: string; emojis: string[] }[] = [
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

export const firstGrapheme = (s: string) => {
  const t = s.trim();
  if (!t) return "";
  try {
    const seg = new (Intl as unknown as { Segmenter: new (l?: string, o?: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter("pt", { granularity: "grapheme" });
    for (const x of seg.segment(t)) return x.segment;
  } catch { /* sem Segmenter */ }
  return Array.from(t)[0] ?? "";
};

/** Grade de emojis por grupo + campo para usar qualquer emoji do teclado. */
export function EmojiPicker({ value, onPick }: { value: string; onPick: (e: string) => void }) {
  const [tab, setTab] = useState(0);
  return (
    <div>
      <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {GROUPS.map((g, i) => (
          <button key={g.label} type="button" className="chip shrink-0" data-on={tab === i} onClick={() => setTab(i)}>{g.label}</button>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {GROUPS[tab].emojis.map((e) => (
          <button
            key={e}
            type="button"
            aria-label={`Escolher ${e}`}
            aria-pressed={value === e}
            onClick={() => onPick(e)}
            className={`grid aspect-square place-items-center rounded-xl text-2xl transition ${value === e ? "bg-ink ring-2 ring-ink" : "bg-wash hover:bg-line"}`}
          >
            {e}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <label className="label">Ou use outro emoji do seu teclado</label>
        <input className="input" placeholder="Toque e escolha um emoji" value="" onChange={(e) => { const g = firstGrapheme(e.target.value); if (g) onPick(g); }} aria-label="Outro emoji" />
      </div>
    </div>
  );
}

/** Campo "Nome" com botão de emoji ao lado; abre a janela de emojis logo abaixo. Envia o emoji em um input oculto (`name`). */
export function EmojiField({ defaultEmoji = "", name = "emoji", value, onChange, children }: { defaultEmoji?: string; name?: string; value?: string; onChange?: (e: string) => void; children: React.ReactNode }) {
  const [own, setOwn] = useState(defaultEmoji);
  const [open, setOpen] = useState(false);
  const emoji = value ?? own;
  const pick = (e: string) => { setOwn(e); onChange?.(e); setOpen(false); };
  return (
    <div>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          aria-label="Escolher emoji"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={`grid w-12 shrink-0 place-items-center rounded-xl border text-2xl transition ${open ? "border-ink bg-wash" : "border-line bg-wash hover:bg-line"}`}
        >
          {emoji || <span className="text-xl opacity-50">🙂</span>}
        </button>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <input type="hidden" name={name} value={emoji} />
      {open && (
        <div className="mt-2 rounded-2xl border border-line bg-surface p-3">
          <EmojiPicker value={emoji} onPick={pick} />
        </div>
      )}
    </div>
  );
}

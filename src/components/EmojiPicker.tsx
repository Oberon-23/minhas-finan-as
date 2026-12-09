"use client";
import { useEffect, useMemo, useRef, useState } from "react";

export const GROUPS: { id: string; icon: string; label: string; items: { e: string; k: string }[] }[] = [
  { id: "g0", icon: "🐾", label: "Pets e animais", items: [
    { e: "🐶", k: "cachorro cao dog pet" },
    { e: "🐱", k: "gato gata cat pet" },
    { e: "🐰", k: "coelho" },
    { e: "🐹", k: "hamster" },
    { e: "🐦", k: "passaro ave" },
    { e: "🐠", k: "peixe aquario" },
    { e: "🐢", k: "tartaruga" },
    { e: "🐴", k: "cavalo" },
    { e: "🐾", k: "patas pet" },
    { e: "🦴", k: "osso racao" },
    { e: "🦜", k: "papagaio" },
    { e: "🐟", k: "peixe" },
    { e: "🐕", k: "cachorro" },
    { e: "🐈", k: "gato" },
    { e: "🐍", k: "cobra" },
    { e: "🦎", k: "lagarto" },
    { e: "🐄", k: "vaca" },
    { e: "🐷", k: "porco" },
    { e: "🦋", k: "borboleta" },
    { e: "🌳", k: "arvore" },
  ] },
  { id: "g1", icon: "🏠", label: "Casa", items: [
    { e: "🏠", k: "casa moradia aluguel" },
    { e: "🏢", k: "predio condominio apartamento" },
    { e: "🛋️", k: "sofa movel" },
    { e: "🛏️", k: "cama quarto" },
    { e: "🧹", k: "limpeza vassoura faxina" },
    { e: "🧺", k: "roupa lavanderia" },
    { e: "🪴", k: "planta vaso" },
    { e: "🔧", k: "conserto manutencao" },
    { e: "🛠️", k: "ferramenta obra reforma" },
    { e: "💡", k: "luz energia lampada" },
    { e: "🚿", k: "banho agua chuveiro" },
    { e: "🔑", k: "chave" },
    { e: "🪑", k: "cadeira" },
    { e: "🔥", k: "gas fogo" },
    { e: "💧", k: "agua" },
    { e: "📶", k: "internet wifi" },
    { e: "📺", k: "tv televisao" },
    { e: "🧴", k: "higiene produto" },
    { e: "🧻", k: "papel higienico" },
    { e: "🪟", k: "janela" },
  ] },
  { id: "g2", icon: "🍽️", label: "Comida", items: [
    { e: "🍕", k: "pizza" },
    { e: "🍔", k: "hamburguer lanche" },
    { e: "🍎", k: "fruta maca" },
    { e: "🥗", k: "salada" },
    { e: "🍰", k: "bolo doce sobremesa" },
    { e: "☕", k: "cafe" },
    { e: "🍷", k: "vinho bebida" },
    { e: "🛒", k: "mercado compras supermercado" },
    { e: "🍳", k: "ovo cozinha" },
    { e: "🥖", k: "pao padaria" },
    { e: "🍫", k: "chocolate" },
    { e: "🧁", k: "cupcake" },
    { e: "🍺", k: "cerveja bar" },
    { e: "🍣", k: "sushi japones" },
    { e: "🍝", k: "massa macarrao" },
    { e: "🥩", k: "carne churrasco" },
    { e: "🍦", k: "sorvete" },
    { e: "🥤", k: "refrigerante suco" },
    { e: "🍿", k: "pipoca" },
    { e: "🥑", k: "abacate" },
  ] },
  { id: "g3", icon: "🚗", label: "Transporte", items: [
    { e: "🚗", k: "carro" },
    { e: "🚌", k: "onibus" },
    { e: "🚲", k: "bicicleta bike" },
    { e: "🛵", k: "moto" },
    { e: "⛽", k: "gasolina combustivel posto" },
    { e: "✈️", k: "aviao viagem passagem" },
    { e: "🚕", k: "taxi uber app" },
    { e: "🚆", k: "trem metro" },
    { e: "🅿️", k: "estacionamento" },
    { e: "🧳", k: "mala viagem" },
    { e: "🛣️", k: "pedagio estrada" },
    { e: "🚢", k: "navio cruzeiro" },
    { e: "🏨", k: "hotel hospedagem" },
    { e: "🗺️", k: "mapa passeio" },
    { e: "🏍️", k: "moto" },
  ] },
  { id: "g4", icon: "💊", label: "Saúde", items: [
    { e: "💊", k: "remedio farmacia" },
    { e: "🩺", k: "medico consulta" },
    { e: "🦷", k: "dentista" },
    { e: "🧘", k: "yoga meditacao" },
    { e: "🏃", k: "corrida exercicio" },
    { e: "💆", k: "massagem spa" },
    { e: "🩹", k: "curativo" },
    { e: "👓", k: "oculos oculista" },
    { e: "🧠", k: "terapia psicologo mente" },
    { e: "💪", k: "academia musculacao treino" },
    { e: "🏋️", k: "academia" },
    { e: "🥦", k: "dieta nutricao" },
    { e: "🩸", k: "exame sangue" },
    { e: "🏥", k: "hospital plano saude" },
    { e: "😴", k: "sono" },
  ] },
  { id: "g5", icon: "🎉", label: "Lazer", items: [
    { e: "🎬", k: "cinema filme" },
    { e: "🎮", k: "jogo game videogame" },
    { e: "🎵", k: "musica show" },
    { e: "🎉", k: "festa comemoracao" },
    { e: "🏖️", k: "praia ferias" },
    { e: "🎨", k: "arte pintura hobby" },
    { e: "📷", k: "foto camera" },
    { e: "🎁", k: "presente" },
    { e: "🎟️", k: "ingresso evento" },
    { e: "🎲", k: "jogo tabuleiro" },
    { e: "⚽", k: "futebol esporte" },
    { e: "🎤", k: "karaoke" },
    { e: "🎸", k: "violao guitarra" },
    { e: "🏕️", k: "camping acampar" },
    { e: "🎳", k: "boliche" },
    { e: "🧩", k: "quebra cabeca" },
    { e: "🎭", k: "teatro" },
    { e: "📖", k: "livro leitura" },
  ] },
  { id: "g6", icon: "📚", label: "Estudo e trabalho", items: [
    { e: "📚", k: "livros estudo" },
    { e: "🎓", k: "faculdade curso formatura" },
    { e: "💼", k: "trabalho emprego" },
    { e: "💻", k: "computador notebook" },
    { e: "✏️", k: "lapis escola material" },
    { e: "🖨️", k: "impressora" },
    { e: "📱", k: "celular telefone" },
    { e: "🎧", k: "fone" },
    { e: "🌐", k: "internet site" },
    { e: "🧪", k: "ciencia laboratorio" },
    { e: "📝", k: "anotacoes" },
    { e: "🗂️", k: "pasta documentos" },
    { e: "📎", k: "escritorio" },
    { e: "🔬", k: "pesquisa" },
  ] },
  { id: "g7", icon: "👶", label: "Família e beleza", items: [
    { e: "👶", k: "bebe filho crianca" },
    { e: "🧸", k: "brinquedo" },
    { e: "🎒", k: "escola mochila" },
    { e: "👗", k: "roupa vestido" },
    { e: "👟", k: "tenis sapato" },
    { e: "💄", k: "maquiagem beleza" },
    { e: "✂️", k: "cabelo salao barbeiro" },
    { e: "🌸", k: "flores" },
    { e: "💍", k: "casamento noivado alianca" },
    { e: "🎂", k: "aniversario bolo" },
    { e: "🤝", k: "amigos ajuda" },
    { e: "❤️", k: "amor namoro casal" },
    { e: "👪", k: "familia" },
    { e: "💅", k: "unha manicure" },
    { e: "🧼", k: "sabonete" },
    { e: "👜", k: "bolsa" },
  ] },
  { id: "g8", icon: "💰", label: "Dinheiro e outros", items: [
    { e: "💰", k: "dinheiro salario" },
    { e: "💳", k: "cartao credito" },
    { e: "🏦", k: "banco" },
    { e: "📈", k: "investimento rendimento" },
    { e: "🧾", k: "conta boleto imposto nota" },
    { e: "🎯", k: "meta objetivo" },
    { e: "🪙", k: "moeda" },
    { e: "📦", k: "encomenda entrega caixa outros" },
    { e: "⭐", k: "favorito" },
    { e: "🌱", k: "crescimento poupar" },
    { e: "🛟", k: "reserva emergencia" },
    { e: "🏷️", k: "promocao desconto" },
    { e: "📌", k: "fixar" },
    { e: "🔔", k: "lembrete alerta" },
    { e: "🔒", k: "seguro protecao" },
    { e: "🚨", k: "urgente" },
  ] },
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

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Janela de emojis: busca, atalhos por grupo (sem rolar para o lado) e grade rolável na vertical. */
export function EmojiPicker({ value, onPick, autoFocus = false }: { value: string; onPick: (e: string) => void; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(GROUPS[0].id);
  const box = useRef<HTMLDivElement>(null);
  const query = norm(q.trim());

  const results = useMemo(
    () => (query ? GROUPS.flatMap((g) => g.items.filter((i) => norm(`${i.k} ${g.label}`).includes(query))) : []),
    [query],
  );

  const jump = (id: string) => {
    const el = box.current?.querySelector<HTMLElement>(`[data-g="${id}"]`);
    if (el && box.current) box.current.scrollTo({ top: el.offsetTop - box.current.offsetTop, behavior: "smooth" });
    setActive(id);
  };
  const onScroll = () => {
    const c = box.current;
    if (!c) return;
    let cur = GROUPS[0].id;
    for (const g of GROUPS) {
      const el = c.querySelector<HTMLElement>(`[data-g="${g.id}"]`);
      if (el && el.offsetTop - c.offsetTop <= c.scrollTop + 12) cur = g.id;
    }
    setActive(cur);
  };

  const Cell = ({ e }: { e: string }) => (
    <button
      type="button"
      aria-label={`Escolher ${e}`}
      aria-pressed={value === e}
      onClick={() => onPick(e)}
      className={`grid aspect-square place-items-center rounded-xl text-2xl transition ${value === e ? "bg-ink ring-2 ring-ink" : "hover:bg-wash active:bg-line"}`}
    >
      {e}
    </button>
  );

  return (
    <div className="grid gap-2">
      <input
        className="input"
        type="search"
        placeholder="Buscar: cachorro, mercado, viagem…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        aria-label="Buscar emoji"
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (results[0]) onPick(results[0].e); } }}
      />
      {!query && (
        <div className="grid grid-cols-9 gap-1 rounded-xl bg-wash p-1" role="tablist" aria-label="Grupos de emojis">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={active === g.id}
              aria-label={g.label}
              title={g.label}
              onClick={() => jump(g.id)}
              className={`grid h-9 place-items-center rounded-lg text-lg transition ${active === g.id ? "bg-surface shadow-sm" : "opacity-70 hover:opacity-100"}`}
            >
              {g.icon}
            </button>
          ))}
        </div>
      )}
      <div ref={box} onScroll={onScroll} className="relative h-64 overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1.5 sm:h-72">
        {query ? (
          results.length ? (
            <div className="grid grid-cols-7 gap-0.5 sm:grid-cols-8">{results.map((i) => <Cell key={i.e} e={i.e} />)}</div>
          ) : (
            <p className="p-4 text-center text-sm text-mute">Nada encontrado. Tente outra palavra ou use o teclado de emojis abaixo.</p>
          )
        ) : (
          GROUPS.map((g) => (
            <section key={g.id} data-g={g.id} className="mb-2">
              <h3 className="sticky top-0 z-10 bg-surface/95 px-1 py-1 text-xs font-semibold text-mute backdrop-blur">{g.label}</h3>
              <div className="grid grid-cols-7 gap-0.5 sm:grid-cols-8">{g.items.map((i) => <Cell key={i.e} e={i.e} />)}</div>
            </section>
          ))
        )}
      </div>
      <input
        className="input"
        placeholder="Ou digite/cole qualquer emoji do seu teclado"
        value=""
        onChange={(e) => { const g = firstGrapheme(e.target.value); if (g) onPick(g); }}
        aria-label="Outro emoji"
        onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
      />
    </div>
  );
}

/** Campo "Nome" com botão de emoji ao lado; abre a janela de emojis (folha no celular, janela central no computador). */
export function EmojiField({ defaultEmoji = "", name = "emoji", value, onChange, placeholder = "🙂", children }: { defaultEmoji?: string; name?: string; value?: string; onChange?: (e: string) => void; placeholder?: string; children: React.ReactNode }) {
  const [own, setOwn] = useState(defaultEmoji);
  const [open, setOpen] = useState(false);
  const emoji = value ?? own;
  const pick = (e: string) => { setOwn(e); onChange?.(e); setOpen(false); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  return (
    <div>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          aria-label="Escolher emoji"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="grid w-12 shrink-0 place-items-center rounded-xl border border-line bg-wash text-2xl transition hover:bg-line"
        >
          {emoji || <span className="text-xl opacity-50">{placeholder}</span>}
        </button>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <input type="hidden" name={name} value={emoji} />
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={(e) => { e.stopPropagation(); setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Escolher emoji" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink shadow-2xl sm:rounded-3xl sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="display text-lg font-bold">Escolha um emoji</h2>
              <button type="button" className="text-sm font-semibold text-cobalt" onClick={() => setOpen(false)}>Fechar</button>
            </div>
            <EmojiPicker value={emoji} onPick={pick} autoFocus={typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches} />
          </div>
        </div>
      )}
    </div>
  );
}

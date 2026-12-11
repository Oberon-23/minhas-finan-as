"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const KEY = "cc-tour-v2";
export const START_TOUR = "cc-start-tour";

type Step = { emoji: string; title: string; body: string; tip?: string; target?: string; href: string };

const STEPS: Step[] = [
  { emoji: "👋", title: "Bem-vindos ao Contas Casal", body: "Aqui vocês acompanham o dinheiro da casa juntos. Este passeio leva cerca de 1 minuto e mostra onde fica cada coisa.", href: "/" },
  { emoji: "📊", title: "Seu mês num relance", body: "Veja quanto sobrou, quanto entrou (em verde) e quanto saiu (em vermelho). Tudo é do casal: o salário e o VA/VR entram somados. Se nada tiver entrado, um aviso explica por que o saldo fica negativo.", target: "hero", href: "/" },
  { emoji: "🔔", title: "Contas a pagar", body: "As próximas contas ficam logo no Resumo, com o valor total em aberto. Ative um lembrete ou leve os vencimentos para a agenda.", tip: "Contas atrasadas aparecem em vermelho.", target: "contas-pagar", href: "/" },
  { emoji: "🧭", title: "Para onde foi", body: "Os gastos do mês por categoria, do maior para o menor, com a porcentagem de cada uma.", target: "para-onde", href: "/" },
  { emoji: "📈", title: "Últimos 6 meses", body: "Gastos e renda mês a mês, com a média e o mês mais caro logo abaixo.", tip: "Toque em um mês para abrir os números dele.", target: "grafico", href: "/" },
  { emoji: "🥧", title: "Maiores gastos", body: "Os maiores lançamentos do mês em gráfico de pizza.", tip: "Toque numa fatia para destacá-la.", target: "pizza", href: "/" },
  { emoji: "💼", title: "Renda fixa do mês", body: "Informe o salário do casal e o VA/VR. Dá para digitar a conta, como 3982 + 4414, e o total sai pronto. Use “Limpar” para zerar um valor salvo. Tudo já entra no Resumo.", target: "renda-fixa", href: "/transacoes" },
  { emoji: "🧾", title: "Lançamentos", body: "Todo o histórico, dia a dia. Filtre por despesas ou receitas e toque num lançamento para editar. No celular, arraste-o para o lado para aparecer a lixeira.", target: "filtros", href: "/transacoes" },
  { emoji: "➕", title: "Lançar", body: "Registre uma despesa ou receita em segundos. Dá para digitar algo como “mercado 85,90 ontem” e o app preenche os campos.", tip: "Escolha um emoji e marque quem pagou, ou Casal.", target: "lancar", href: "/transacoes" },
  { emoji: "📅", title: "Contas do mês", body: "Veja o que já foi pago, o que falta e o que venceu. Contas atrasadas ficam em vermelho, no topo.", target: "contas-hero", href: "/contas" },
  { emoji: "🧩", title: "Nova conta", body: "Cadastre aluguel, luz, internet e outras contas fixas com o dia do vencimento. Use “Marcar como paga” quando pagar e “Desfazer” se foi engano.", target: "nova-conta", href: "/contas" },
  { emoji: "🎚️", title: "Quanto guardar", body: "Mexa no controle e veja quanto dá para guardar por mês com a sobra de vocês.", target: "simulador", href: "/guardar" },
  { emoji: "🎯", title: "Objetivos", body: "Crie metas, como reserva de emergência ou viagem, e registre cada depósito para ver o progresso.", target: "novo-objetivo", href: "/guardar" },
  { emoji: "🧮", title: "Categorias e limites", body: "Defina um limite por categoria, e o Resumo avisa quando passar de 80%.", tip: "Crie categorias próprias, como Pets, com o emoji que quiserem.", target: "nova-categoria", href: "/orcamento" },
  { emoji: "🗓️", title: "Calendário", body: "O mês inteiro de uma vez. Os pontinhos mostram o que aconteceu em cada dia: receita, despesa, conta que vence e dinheiro guardado. Quanto mais forte o fundo vermelho, mais se gastou naquele dia.", tip: "No topo, o resumo do mês e o dia mais caro. Toque nele para ir até lá.", target: "cal-grade", href: "/calendario" },
  { emoji: "👆", title: "Movimentação do dia", body: "Toque em um dia para ver tudo o que aconteceu nele: lançamentos, contas que vencem e o que foi guardado. Toque em um lançamento para editar ou apagar, e use \"Lançar neste dia\" para adicionar. As setas passam de um dia ao outro e \"Hoje\" volta.", target: "cal-dia", href: "/calendario" },
  { emoji: "🛒", title: "Lista de compras", body: "Anote o que falta comprar e marque cada item no mercado. A lista fica guardada no seu aparelho.", tip: "Preço estimado é opcional.", target: "lista-add", href: "/lista" },
  { emoji: "🧾", title: "Finalizar a compra", body: "Use o X para tirar um item da lista. Quando todos estiverem no carrinho, aparece “Lista completa”: informe o total e escolha pagar com vale ou com salário. A compra vai direto para Lançamentos.", href: "/lista" },
  { emoji: "🎉", title: "Tudo pronto", body: "É só começar a lançar. Para rever este passeio, use “Ver o tour” no menu lateral ou no fim do Resumo.", href: "/" },
];

type Rect = { top: number; left: number; width: number; height: number };
type Pos = { top: number; left: number };

function visibleTarget(name?: string): HTMLElement | null {
  if (!name) return null;
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}
const rectOf = (el: HTMLElement): Rect => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height }; };

const isFixed = (el: HTMLElement | null) => { for (let n = el; n; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return true; return false; };

const GAP = 14;
const MARGIN = 12;

/** Escolhe onde pôr o cartão: abaixo, acima, à direita ou, na falta de espaço, no centro. */
function place(rect: Rect | null, w: number, h: number): Pos {
  const vw = window.innerWidth, vh = window.innerHeight;
  if (vw < 640 && rect) {
    // celular: o cartão fica fixo embaixo (ou no topo, se o alvo estiver embaixo), sem pular de lugar
    const left = Math.max(MARGIN, (vw - w) / 2);
    const bottomTop = vh - h - MARGIN;
    const overlapsBottom = rect.top + rect.height + GAP > bottomTop;
    return overlapsBottom && rect.top > h + GAP + MARGIN ? { top: MARGIN, left } : { top: bottomTop, left };
  }
  const center = { top: Math.max(MARGIN, (vh - h) / 2), left: Math.max(MARGIN, (vw - w) / 2) };
  if (!rect) return center;
  const clampX = (x: number) => Math.min(Math.max(MARGIN, x), vw - w - MARGIN);
  const below = rect.top + rect.height + GAP;
  const above = rect.top - h - GAP;
  const cx = clampX(rect.left + rect.width / 2 - w / 2);
  if (below + h <= vh - MARGIN) return { top: below, left: cx };
  if (above >= MARGIN) return { top: above, left: cx };
  const right = rect.left + rect.width + GAP;
  if (right + w <= vw - MARGIN) return { top: Math.min(Math.max(MARGIN, rect.top + rect.height / 2 - h / 2), vh - h - MARGIN), left: right };
  return center;
}

export default function Tour() {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rectS, setRectS] = useState<{ r: Rect; step: number } | null>(null);
  const [scrolling, setScrolling] = useState(false);
  const [glide, setGlide] = useState(false);
  const prevHref = useRef<string | null>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const [view, setView] = useState<Rect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const targetEl = useRef<HTMLElement | null>(null);
  const step = STEPS[i];

  const finish = useCallback(() => {
    try { localStorage.setItem(KEY, "1"); } catch { /* sem storage */ }
    setOpen(false);
    router.push("/", { scroll: false });
  }, [router]);

  // abre sozinho no primeiro acesso, ou quando pedirem para rever
  useEffect(() => {
    let seen = false;
    try { seen = !!localStorage.getItem(KEY); } catch { /* sem storage */ }
    const t = seen ? undefined : setTimeout(() => { setI(0); setOpen(true); }, 800);
    const start = () => { setI(0); setOpen(true); };
    window.addEventListener(START_TOUR, start);
    return () => { clearTimeout(t); window.removeEventListener(START_TOUR, start); };
  }, []);

  // vai para a tela do passo
  useEffect(() => { if (open && path !== step.href) router.push(step.href, { scroll: false }); }, [open, i]); // eslint-disable-line react-hooks/exhaustive-deps

  // procura o alvo (a tela pode demorar a abrir), rola suavemente até ele e acompanha rolagem/redimensionamento
  useEffect(() => {
    if (!open) return;
    targetEl.current = null;
    const pageChanged = prevHref.current !== null && prevHref.current !== step.href;
    prevHref.current = step.href;
    if (pageChanged || !step.target) { setRectS(null); setView(null); }
    if (!step.target) return;
    let tries = 0;
    const find = setInterval(() => {
      const el = visibleTarget(step.target);
      if (el && !el.closest("[data-tour-skip]")) {
        clearInterval(find);
        targetEl.current = el;
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const cardH = card.current?.offsetHeight ?? 260;
        const th = Math.min(r.height, vh - cardH - GAP - 2 * MARGIN);
        const mobile = window.innerWidth < 640;
        const want = mobile
          ? Math.max(MARGIN + 4, (vh - cardH - GAP - MARGIN - th) / 2)
          : th + GAP + cardH + 2 * MARGIN <= vh ? (vh - (th + GAP + cardH)) / 2 : MARGIN + 4;
        if (!isFixed(el) && Math.abs(r.top - want) > 4) window.scrollTo({ top: window.scrollY + r.top - want, behavior: "smooth" });
        setRectS({ r: rectOf(el), step: i });
      } else if (++tries > 25) clearInterval(find);
    }, 120);
    let t: ReturnType<typeof setTimeout>;
    const update = () => { const el = targetEl.current; if (el && el.isConnected) setRectS({ r: rectOf(el), step: i }); };
    const onScroll = () => { setScrolling(true); clearTimeout(t); t = setTimeout(() => setScrolling(false), 160); update(); };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", onScroll, true);
    return () => { clearInterval(find); clearTimeout(t); window.removeEventListener("resize", update); window.removeEventListener("scroll", onScroll, true); };
  }, [open, i, step.target, step.href]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!open || !card.current) return;
    const { offsetWidth: w, offsetHeight: h } = card.current;
    const vh = window.innerHeight;
    if (!step.target) { setView(null); setPos(place(null, w, h)); return; }
    // espera o alvo deste passo: até lá, mantém o destaque e o cartão onde estão
    if (!rectS || rectS.step !== i) return;
    const rect = rectS.r;
    const shownH = Math.min(rect.height, Math.max(vh - h - GAP - 2 * MARGIN, 60));
    const shown = { ...rect, height: shownH };
    setView(shown);
    setPos(place(shown, w, h));
  }, [open, i, rectS, step.target]);

  useEffect(() => { if (pos && !glide) { const t = setTimeout(() => setGlide(true), 80); return () => clearTimeout(t); } }, [pos, glide]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, STEPS.length - 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish]);

  if (!open) return null;
  const last = i === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Tour do app">
      <div
        aria-hidden
        className={`pointer-events-none absolute rounded-2xl ${view ? "tour-ring ring-2 ring-blush" : ""} ${scrolling ? "" : "transition-[top,left,width,height] duration-500 ease-out"}`}
        style={view
          ? { top: view.top - 6, left: view.left - 6, width: view.width + 12, height: view.height + 12, boxShadow: "0 0 0 9999px rgba(20,16,10,.62)" }
          : { top: "50%", left: "50%", width: 0, height: 0, boxShadow: "0 0 0 9999px rgba(20,16,10,.62)" }}
      />

      <div
        ref={card}
        className={`tour-card absolute w-[min(calc(100vw-1.5rem),22rem)] rounded-3xl bg-surface p-5 text-ink shadow-2xl max-sm:rounded-[1.4rem] max-sm:p-4 ${glide && !scrolling ? "transition-[top,left] duration-500 ease-out" : ""}`}
        style={pos ? { top: pos.top, left: pos.left } : { visibility: "hidden", top: 0, left: 0 }}
      >
        <div key={i} className="tour-swap">
        <div className="mb-1 flex items-center justify-between text-xs font-semibold text-mute">
          <span>Passo {i + 1} de {STEPS.length}</span>
          {!last && <button className="rounded-md px-1 py-0.5 hover:text-ink" onClick={finish}>Pular</button>}
        </div>
        <div className="mb-2 flex items-center gap-3 max-sm:mb-1.5 max-sm:gap-2.5">
          <span aria-hidden className="tour-emoji grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blush text-2xl max-sm:h-10 max-sm:w-10 max-sm:rounded-xl max-sm:text-xl">{step.emoji}</span>
          <h2 className="display text-xl font-bold leading-tight [text-wrap:balance] max-sm:text-lg">{step.title}</h2>
        </div>
        <p className="text-[15px] leading-relaxed text-mute [text-wrap:pretty] max-sm:text-sm max-sm:leading-snug">{step.body}</p>
        {step.tip && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-sun-soft px-3 py-2 text-sm font-medium max-sm:mt-2 max-sm:py-1.5 max-sm:text-[13px] text-sun-ink [text-wrap:pretty]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="mt-0.5 shrink-0"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>
            {step.tip}
          </p>
        )}
        </div>
        <div className="mt-4 h-1.5 overflow-hidden max-sm:mt-3 max-sm:h-1 rounded-full bg-line" aria-hidden><div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="mt-4 flex gap-2 max-sm:mt-3">
          {i > 0 && <button className="btn-ghost" onClick={() => setI(i - 1)}>Voltar</button>}
          <button className="btn flex-1 max-sm:py-2" onClick={() => (last ? finish() : setI(i + 1))} autoFocus>
            {i === 0 ? "Começar o tour" : last ? "Começar a usar" : "Próximo"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Botão discreto para rever o tour. */
export function TourLink({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={`inline-flex items-center gap-2 max-md:min-h-10 text-sm font-semibold text-mute transition hover:text-ink ${className}`} onClick={() => window.dispatchEvent(new Event(START_TOUR))}>
      <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full border border-current text-xs">?</span> Ver o tour
    </button>
  );
}

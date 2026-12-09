"use client";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";

const KEY = "cc-tour-v1";
export const START_TOUR = "cc-start-tour";

type Step = { emoji: string; title: string; body: string; target?: string; href: string };

const STEPS: Step[] = [
  { emoji: "👋", title: "Bem-vindos ao Contas Casal", body: "Aqui vocês dois acompanham o dinheiro da casa num só lugar. Um passeio rápido de 1 minuto mostra onde fica cada coisa.", href: "/" },
  { emoji: "📊", title: "Resumo", body: "É a tela inicial: saldo do mês, quanto entrou e saiu, quem pagou o quê e para onde o dinheiro foi. Toque nos meses do gráfico e nos gastos para ver os detalhes.", target: "resumo", href: "/" },
  { emoji: "🧾", title: "Lançamentos", body: "Todo o histórico de entradas e saídas, dia a dia. Toque em Lançar para adicionar: preencha os campos ou digite algo como “mercado 85,90 ontem” e o app preenche sozinho. Dá para escolher um emoji para cada lançamento.", target: "lancamentos", href: "/transacoes" },
  { emoji: "📅", title: "Contas", body: "As contas fixas da casa com o dia de vencimento. Marque como paga quando pagar, ative lembretes e leve os vencimentos para a agenda. Contas atrasadas aparecem em vermelho no topo.", target: "contas", href: "/contas" },
  { emoji: "🎯", title: "Guardar", body: "Crie objetivos, como a reserva de emergência ou uma viagem, e acompanhe quanto já foi guardado. O simulador mostra em quanto tempo vocês chegam lá.", target: "guardar", href: "/guardar" },
  { emoji: "🧮", title: "Orçamento", body: "Defina um limite mensal para cada categoria; o Resumo avisa quando passar de 80%. Também dá para criar categorias próprias, como Pets, com o emoji que quiserem.", target: "orcamento", href: "/orcamento" },
  { emoji: "🎉", title: "Tudo pronto!", body: "É só começar a lançar. Para rever este passeio, use “Ver o tour” no menu lateral ou no fim do Resumo.", href: "/" },
];

type Rect = { top: number; left: number; width: number; height: number };

function findTarget(name?: string): Rect | null {
  if (!name) return null;
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return { top: r.top, left: r.left, width: r.width, height: r.height };
  }
  return null;
}

export default function Tour() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const step = STEPS[i];

  const finish = useCallback(() => {
    try { localStorage.setItem(KEY, "1"); } catch { /* sem storage */ }
    setOpen(false);
    router.push("/", { scroll: false });
  }, [router]);

  useEffect(() => {
    let seen = false;
    try { seen = !!localStorage.getItem(KEY); } catch { /* sem storage */ }
    const t = seen ? undefined : setTimeout(() => { setI(0); setOpen(true); }, 800);
    const start = () => { setI(0); setOpen(true); };
    window.addEventListener(START_TOUR, start);
    return () => { clearTimeout(t); window.removeEventListener(START_TOUR, start); };
  }, []);

  useEffect(() => { if (open) router.push(step.href, { scroll: false }); }, [open, i]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => setRect(findTarget(step.target));
    update();
    const t = setTimeout(update, 250);
    window.addEventListener("resize", update);
    return () => { clearTimeout(t); window.removeEventListener("resize", update); };
  }, [open, i, step.target]);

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
  const cardAtTop = !!rect && rect.top > window.innerHeight / 2;

  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Tour do app">
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-2xl ring-2 ring-blush transition-all duration-300"
          style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8, boxShadow: "0 0 0 9999px rgba(20,16,10,.62)" }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-[rgba(20,16,10,.62)]" />
      )}
      <div className={`pointer-events-none absolute inset-0 flex justify-center p-4 ${cardAtTop ? "items-start pt-[12vh]" : "items-center"}`}>
        <div className="pointer-events-auto w-full max-w-sm rounded-3xl bg-surface p-6 text-ink shadow-2xl">
          <div className="mb-3 flex items-center gap-3">
            <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blush text-2xl">{step.emoji}</span>
            <h2 className="display text-xl font-bold leading-tight">{step.title}</h2>
          </div>
          <p className="text-[15px] leading-relaxed text-mute">{step.body}</p>
          <div className="mt-5 flex items-center justify-between gap-3">
            <div className="flex gap-1.5" aria-label={`Passo ${i + 1} de ${STEPS.length}`}>
              {STEPS.map((_, n) => <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-ink" : "w-1.5 bg-line"}`} />)}
            </div>
            {!last && <button className="text-sm font-semibold text-mute" onClick={finish}>Pular</button>}
          </div>
          <div className="mt-4 flex gap-2">
            {i > 0 && <button className="btn-ghost" onClick={() => setI(i - 1)}>Voltar</button>}
            <button className="btn flex-1 justify-center" onClick={() => (last ? finish() : setI(i + 1))} autoFocus>
              {i === 0 ? "Começar o tour" : last ? "Começar a usar" : "Próximo"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Botão discreto para rever o tour. */
export function TourLink({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={`inline-flex items-center gap-2 text-sm font-semibold text-mute transition hover:text-ink ${className}`} onClick={() => window.dispatchEvent(new Event(START_TOUR))}>
      <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full border border-current text-xs">?</span> Ver o tour
    </button>
  );
}

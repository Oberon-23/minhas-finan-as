"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Área com rolagem vertical (toque no celular, roda do mouse no computador) e um esmaecido no rodapé enquanto houver mais conteúdo. */
export default function Scroller({ className = "", fill = false, children }: { className?: string; fill?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    setScrolled(el.scrollTop > 4);
  }, []);

  useEffect(() => {
    check();
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [check, children]);

  return (
    <div className={fill ? "flex min-h-0 flex-1 flex-col" : "relative"}>
      <div
        ref={ref}
        onScroll={check}
        tabIndex={0}
        className={`${fill ? "min-h-0 flex-1" : ""} overflow-y-auto overscroll-contain pr-3.5 [scrollbar-width:thin] [scrollbar-color:var(--color-line)_transparent] ${className}`}
        style={more ? { WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 28px), transparent)", maskImage: "linear-gradient(to bottom, #000 calc(100% - 28px), transparent)" } : undefined}
      >
        {children}
      </div>
      {more ? (
        <button
          type="button"
          onClick={() => ref.current?.scrollBy({ top: Math.max(120, ref.current.clientHeight * 0.8), behavior: "smooth" })}
          className="mx-auto mt-1 flex items-center gap-1 rounded-full px-3 py-1 max-md:min-h-10 text-xs font-semibold text-mute transition hover:bg-wash hover:text-ink"
        >
          <span className="[@media(hover:hover)]:hidden">Deslize para ver mais</span>
          <span className="hidden [@media(hover:hover)]:inline">Ver mais</span>
          <span aria-hidden>↓</span>
        </button>
      ) : scrolled ? (
        <button
          type="button"
          onClick={() => ref.current?.scrollTo({ top: 0, behavior: "smooth" })}
          className="mx-auto mt-1 flex items-center gap-1 rounded-full px-3 py-1 max-md:min-h-10 text-xs font-semibold text-mute transition hover:bg-wash hover:text-ink"
        >
          Voltar ao topo <span aria-hidden>↑</span>
        </button>
      ) : null}
    </div>
  );
}

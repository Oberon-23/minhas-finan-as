"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Área com rolagem vertical (toque no celular, roda do mouse no computador) e um esmaecido no rodapé enquanto houver mais conteúdo. */
export default function Scroller({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);

  const check = useCallback(() => {
    const el = ref.current;
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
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
    <div className="relative">
      <div
        ref={ref}
        onScroll={check}
        tabIndex={0}
        className={`overflow-y-auto overscroll-contain pr-3.5 [scrollbar-width:thin] [scrollbar-color:var(--color-line)_transparent] ${className}`}
        style={more ? { WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 28px), transparent)", maskImage: "linear-gradient(to bottom, #000 calc(100% - 28px), transparent)" } : undefined}
      >
        {children}
      </div>
      {more && <p aria-hidden className="mt-1 text-center text-[11px] font-semibold text-mute">Deslize para ver mais ↓</p>}
    </div>
  );
}

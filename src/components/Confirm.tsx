"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type Opts = { title: string; body?: string; confirmLabel?: string; emoji?: string; tone?: "danger" | "warn" };
type Ask = (o: Opts) => Promise<boolean>;

const Ctx = createContext<Ask>(async () => false);
export const useConfirm = () => useContext(Ctx);

/** Diálogo de confirmação no estilo do app (substitui o confirm() do navegador). */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<Opts | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const ask = useCallback<Ask>((o) => new Promise<boolean>((res) => { resolver.current = res; setOpts(o); }), []);
  const close = useCallback((v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null); }, []);

  useEffect(() => {
    if (!opts) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opts, close]);

  return (
    <Ctx.Provider value={ask}>
      {children}
      {opts && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={() => close(false)}>
          <div role="alertdialog" aria-modal="true" aria-label={opts.title} onClick={(e) => e.stopPropagation()} className="rise w-full max-w-sm rounded-3xl bg-surface p-6 text-center text-ink shadow-2xl">
            <div aria-hidden className={`mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full text-2xl ${opts.tone === "warn" ? "bg-sun" : "bg-blush"}`}>{opts.emoji ?? "🗑️"}</div>
            <h2 className="display text-xl font-bold">{opts.title}</h2>
            {opts.body && <p className="mt-1.5 text-sm text-mute">{opts.body}</p>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button ref={cancelRef} className="btn-ghost justify-center" onClick={() => close(false)}>Cancelar</button>
              <button className={`btn justify-center ${opts.tone === "warn" ? "!bg-sun !text-[#14161c] hover:!brightness-90" : "!bg-neg !text-white hover:!brightness-90"}`} onClick={() => close(true)}>{opts.confirmLabel ?? "Excluir"}</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

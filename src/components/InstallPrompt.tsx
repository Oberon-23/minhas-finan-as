"use client";
import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const KEY = "cc-install-v1";
const DAYS = 14;

/** No celular, convida a colocar o app na tela inicial (Android instala direto; iPhone mostra o passo a passo). */
export default function InstallPrompt() {
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false);
  const [ev, setEv] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    const mobile = window.matchMedia("(max-width: 767px)").matches && window.matchMedia("(pointer: coarse)").matches;
    if (standalone || !mobile) return;
    try { const t = Number(localStorage.getItem(KEY)); if (t && Date.now() - t < DAYS * 864e5) return; } catch { /* sem storage */ }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEv(e as BIPEvent); };
    const onInstalled = () => { setShow(false); try { localStorage.setItem(KEY, String(Date.now() * 10)); } catch { /* */ } };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const t = setTimeout(() => setShow(true), 2500);
    return () => { clearTimeout(t); window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  const dismiss = () => { setShow(false); setHelp(false); try { localStorage.setItem(KEY, String(Date.now())); } catch { /* */ } };
  const install = async () => {
    if (ev) {
      await ev.prompt();
      const r = await ev.userChoice;
      setEv(null);
      if (r.outcome === "accepted") return setShow(false);
      return dismiss();
    }
    setHelp(true);
  };

  if (!show) return null;
  return (
    <>
      <div role="dialog" aria-label="Instalar o app" className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-[0_10px_30px_-10px_rgba(20,22,28,.45)]" style={{ marginTop: "env(safe-area-inset-top)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">Coloque na tela inicial</p>
          <p className="text-xs leading-snug text-mute">Abre como um app, sem barra do navegador.</p>
        </div>
        <button type="button" className="btn shrink-0 px-3 py-2 text-sm" onClick={install}>Adicionar</button>
        <button type="button" aria-label="Agora não" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-mute hover:bg-wash" onClick={dismiss}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {help && (
        <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setHelp(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Adicionar à tela inicial</h2>
              <button type="button" className="btn-ghost" onClick={() => setHelp(false)}>Fechar</button>
            </div>
            {ios ? (
              <ol className="grid gap-3 text-[15px]">
                <li><b>1.</b> Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima), na barra do Safari.</li>
                <li><b>2.</b> Role as opções e toque em <b>Adicionar à Tela de Início</b>.</li>
                <li><b>3.</b> Toque em <b>Adicionar</b>. O ícone aparece na tela inicial.</li>
              </ol>
            ) : (
              <ol className="grid gap-3 text-[15px]">
                <li><b>1.</b> Toque no menu do navegador (os três pontinhos ⋮).</li>
                <li><b>2.</b> Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar app</b>.</li>
                <li><b>3.</b> Confirme. O ícone aparece na tela inicial.</li>
              </ol>
            )}
            <button type="button" className="btn mt-5 w-full" onClick={dismiss}>Entendi</button>
          </div>
        </div>
      )}
    </>
  );
}

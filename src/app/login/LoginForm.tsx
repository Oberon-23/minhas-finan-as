"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const traduz = (m: string) => {
  const t = m.toLowerCase();
  if (t.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (t.includes("not authorized") || t.includes("database error")) return "Este e-mail não tem permissão para criar conta.";
  if (t.includes("already registered")) return "Este e-mail já tem conta. Use “Entrar”.";
  if (t.includes("password") && t.includes("6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (t.includes("email not confirmed")) return "Confirme o e-mail pelo link que enviamos antes de entrar.";
  if (t.includes("rate limit")) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return "Não foi possível concluir. Tente de novo.";
};

const rules = (p: string) => [
  { ok: p.length >= 8, label: "Pelo menos 8 caracteres" },
  { ok: /[a-z]/.test(p) && /[A-Z]/.test(p), label: "Letras maiúsculas e minúsculas" },
  { ok: /\d/.test(p), label: "Pelo menos um número" },
  { ok: /[^A-Za-z0-9]/.test(p), label: "Pelo menos um símbolo (! ? @ # …)" },
];

export default function LoginForm({ perfilFaltando, linkInvalido }: { perfilFaltando: boolean; linkInvalido: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [show, setShow] = useState(false);
  const [keep, setKeep] = useState(true);
  const [msg, setMsg] = useState<string | null>(perfilFaltando ? "Sua conta ainda não está liberada para este app." : linkInvalido ? "O link de confirmação venceu ou já foi usado. Entre com e-mail e senha ou peça um novo." : null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function resend() {
    setMsg(null); setBusy(true);
    const { error } = await createClient().auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    setBusy(false);
    if (error) setMsg(traduz(error.message)); else setInfo("E-mail reenviado. Pode levar alguns minutos.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null); setInfo(null); setBusy(true);
    if (mode === "up") {
      if (!rules(pass).every((r) => r.ok)) { setBusy(false); return setMsg("Escolha uma senha forte: cumpra todos os itens da lista."); }
      if (pass !== pass2) { setBusy(false); return setMsg("As senhas não são iguais."); }
    }
    document.cookie = `cc-keep=${keep ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
    const sb = createClient();
    if (mode === "in") {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass });
      if (error) { setBusy(false); return setMsg(traduz(error.message)); }
      router.replace("/");
      router.refresh();
      return;
    }
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pass, options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    setBusy(false);
    if (error) return setMsg(traduz(error.message));
    if (data.session) { router.replace("/"); router.refresh(); return; }
    setInfo(`Enviamos um e-mail de confirmação para ${email.trim()}. Abra o link (olhe o spam se não chegar) e depois entre.`);
    setSent(true);
    setMode("in");
  }

  return (
    <form onSubmit={submit} className="card grid gap-3 p-5">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-wash p-1 text-sm" role="tablist">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg(null); setPass2(""); }}
            className={`rounded-lg py-2 font-semibold transition ${mode === m ? "bg-surface text-ink shadow-sm" : "text-mute hover:text-ink"}`}>
            {m === "in" ? "Entrar" : "Criar conta"}
          </button>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" className="input" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="senha">{mode === "up" ? "Crie uma senha forte" : "Senha"}</label>
        <div className="relative">
          <input id="senha" className="input pr-20" type={show ? "text" : "password"} autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={mode === "up" ? 8 : 6} required value={pass} onChange={(e) => setPass(e.target.value)} />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-sm font-semibold text-cobalt" aria-pressed={show}>{show ? "Ocultar" : "Mostrar"}</button>
        </div>
      </div>
      {mode === "up" && (
        <>
          <ul className="grid gap-1 text-xs" aria-label="Requisitos da senha">
            {rules(pass).map((r) => (
              <li key={r.label} className={`flex items-center gap-2 ${r.ok ? "text-pos" : "text-mute"}`}>
                <span aria-hidden className="grid h-4 w-4 place-items-center rounded-full border border-current text-[10px]">{r.ok ? "✓" : ""}</span>{r.label}
              </li>
            ))}
          </ul>
          <div>
            <label className="label" htmlFor="senha2">Confirme sua senha</label>
            <input id="senha2" className="input" type={show ? "text" : "password"} autoComplete="new-password" required value={pass2} onChange={(e) => setPass2(e.target.value)} />
            {pass2 && <p className={`mt-1 text-xs ${pass === pass2 ? "text-pos" : "text-neg"}`}>{pass === pass2 ? "As senhas são iguais." : "As senhas ainda não são iguais."}</p>}
          </div>
        </>
      )}
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
        <input type="checkbox" className="h-5 w-5 accent-[var(--color-ink)]" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
        Manter conectado neste aparelho
      </label>
      {msg && <p className="rounded-lg bg-wash p-2 text-sm text-warn" role="alert">{msg}</p>}
      {info && <p className="rounded-lg bg-pos/15 p-2 text-sm text-ink" role="status">{info}</p>}
      <button className="btn w-full py-3" disabled={busy}>{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}</button>
      {(sent || (msg ?? "").includes("Confirme o e-mail")) && email && <button type="button" className="btn-ghost justify-self-center text-sm" disabled={busy} onClick={resend}>Reenviar e-mail de confirmação</button>}
      {mode === "up" && <p className="text-center text-xs text-mute">Só e-mails liberados pelo casal conseguem criar conta. Guarde a senha em um lugar seguro.</p>}
    </form>
  );
}

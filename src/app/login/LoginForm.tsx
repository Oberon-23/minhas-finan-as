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

export default function LoginForm({ perfilFaltando }: { perfilFaltando: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState<string | null>(perfilFaltando ? "Sua conta ainda não está liberada para este app." : null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null); setInfo(null); setBusy(true);
    const sb = createClient();
    if (mode === "in") {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass });
      if (error) { setBusy(false); return setMsg(traduz(error.message)); }
      router.replace("/");
      router.refresh();
      return;
    }
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pass });
    setBusy(false);
    if (error) return setMsg(traduz(error.message));
    if (data.session) { router.replace("/"); router.refresh(); return; }
    setInfo("Conta criada. Confirme o e-mail pelo link que enviamos e depois entre.");
    setMode("in");
  }

  return (
    <form onSubmit={submit} className="card grid gap-3 p-5">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-wash p-1 text-sm" role="tablist">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg(null); }}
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
        <label className="label" htmlFor="senha">Senha</label>
        <input id="senha" className="input" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={6} required value={pass} onChange={(e) => setPass(e.target.value)} />
      </div>
      {msg && <p className="rounded-lg bg-wash p-2 text-sm text-warn" role="alert">{msg}</p>}
      {info && <p className="rounded-lg bg-pos/15 p-2 text-sm text-ink" role="status">{info}</p>}
      <button className="btn w-full py-3" disabled={busy}>{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}</button>
      {mode === "up" && <p className="text-center text-xs text-mute">Só e-mails liberados pelo casal conseguem criar conta.</p>}
    </form>
  );
}

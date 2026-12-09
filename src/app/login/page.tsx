"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    if (mode === "in") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg("E-mail ou senha incorretos.");
      else {
        router.replace("/");
        router.refresh();
      }
    } else {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
      if (error) setMsg(/não tem acesso|Database error/i.test(error.message) ? "Este e-mail não tem acesso ao app." : error.message);
      else if (data.session) {
        router.replace("/");
        router.refresh();
      } else setMsg("Conta criada! Confirme pelo e-mail que enviamos e depois entre.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-5xl">🏡</div>
        <h1 className="mt-2 text-2xl font-bold text-violet-900">Casal Finanças</h1>
        <p className="text-sm text-violet-900/60">Só para nós dois</p>
      </div>
      <form onSubmit={submit} className="card flex flex-col gap-3">
        {mode === "up" && (
          <div>
            <label className="label">Seu nome</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Breno" />
          </div>
        )}
        <div>
          <label className="label">E-mail</label>
          <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label">Senha</label>
          <input
            className="input"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {msg && <p className="rounded-lg bg-violet-50 p-2 text-sm text-violet-900">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}</button>
        <button type="button" className="btn-ghost text-sm" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
          {mode === "in" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}

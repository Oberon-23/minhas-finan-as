import LoginForm from "./LoginForm";

export const metadata = { title: "Entrar · Contas Casal" };

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const erro = (await searchParams).erro;
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-6 px-5 py-10">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="" width={72} height={72} className="mx-auto h-[72px] w-[72px] rounded-2xl" />
        <h1 className="display mt-3 text-3xl font-bold">Contas Casal</h1>
        <p className="mt-1 text-sm text-mute">As contas de vocês dois, em um só lugar.</p>
      </div>
      <LoginForm perfilFaltando={erro === "perfil"} linkInvalido={erro === "link"} />
    </main>
  );
}

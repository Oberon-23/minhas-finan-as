import { getContext } from "@/lib/data";
import Nav from "@/components/Nav";
import AddButton from "@/components/AddButton";
import ThemeToggle from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, members } = await getContext();
  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pb-32 pt-4 md:ml-56 md:max-w-4xl md:px-8 md:pb-16 md:pt-6">
      <p className="mb-3 rounded-xl bg-amber-50 p-2 text-center text-xs text-amber-900">
        Versão de layout: dados de exemplo, sem login e sem banco de dados.
      </p>
      <header className="mb-3 flex items-center justify-between text-sm text-violet-900/60">
        <span>Olá, <b className="text-violet-900">{me.name}</b> 👋</span>
        <span className="flex items-center">
          <span className="md:hidden"><ThemeToggle compact /></span>
        </span>
      </header>
      {children}
      <AddButton members={members} meId={me.id} />
      <Nav />
    </div>
  );
}

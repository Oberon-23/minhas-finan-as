import { getContext } from "@/lib/data";
import { signOut } from "../actions";
import Nav from "@/components/Nav";
import AddButton from "@/components/AddButton";
import ThemeToggle from "@/components/ThemeToggle";
import { IS_DEMO } from "@/lib/demo";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, members } = await getContext();
  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pb-32 pt-4 md:ml-56 md:max-w-4xl md:px-8 md:pb-16 md:pt-6">
      {IS_DEMO && (
        <p className="mb-3 rounded-xl bg-amber-50 p-2 text-center text-xs text-amber-900">
          Modo demonstração: dados de exemplo, sem login. Ligue o Supabase para usar de verdade.
        </p>
      )}
      <header className="mb-3 flex items-center justify-between text-sm text-violet-900/60">
        <span>Olá, <b className="text-violet-900">{me.name}</b> 👋</span>
        <span className="flex items-center">
          <span className="md:hidden"><ThemeToggle compact /></span>
          <form action={signOut}><button className="btn-ghost text-sm">Sair</button></form>
        </span>
      </header>
      {children}
      <AddButton members={members} meId={me.id} />
      <Nav />
    </div>
  );
}

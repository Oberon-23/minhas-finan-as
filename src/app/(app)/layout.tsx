import { getContext } from "@/lib/data";
import Nav, { Logo } from "@/components/Nav";
import AddButton from "@/components/AddButton";
import ThemeToggle from "@/components/ThemeToggle";
import { ConfirmProvider } from "@/components/Confirm";
import ScrollLock from "@/components/ScrollLock";
import { CategoriesProvider } from "@/components/Categories";
import Tour from "@/components/Tour";
import Shell from "@/components/Shell";
import Realtime from "@/components/Realtime";
import { signOut } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, members, sb } = await getContext();
  const { data: cats } = await sb.from("categories").select("name,emoji").order("created_at");
  const custom = (cats ?? []).map((c) => ({ name: c.name as string, emoji: c.emoji as string }));
  return (
    <ConfirmProvider>
      <ScrollLock />
      <Realtime />
    <CategoriesProvider custom={custom}>
    <Shell>
      <header className="mb-5 flex items-center justify-between">
        <span className="md:hidden"><Logo /></span>
        <span className="hidden text-sm text-mute md:block">Olá, <b className="font-semibold text-ink">{me.name}</b></span>
        <span className="flex items-center gap-2">
          <form action={signOut}><button className="btn-ghost px-3 py-1 text-sm !text-mute hover:!text-ink">Sair</button></form>
          <span className="md:hidden"><ThemeToggle compact /></span>
        </span>
      </header>
      {children}
      <AddButton members={members} meId={me.id} />
      <Nav />
      <Tour />
    </Shell>
    </CategoriesProvider>
    </ConfirmProvider>
  );
}

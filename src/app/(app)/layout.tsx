import { getContext } from "@/lib/data";
import Nav, { Logo } from "@/components/Nav";
import AddButton from "@/components/AddButton";
import ThemeToggle from "@/components/ThemeToggle";
import { ConfirmProvider } from "@/components/Confirm";
import { CategoriesProvider } from "@/components/Categories";
import Tour from "@/components/Tour";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, members, sb } = await getContext();
  const { data: cats } = await sb.from("categories").select("name,emoji").order("created_at");
  const custom = (cats ?? []).map((c) => ({ name: c.name as string, emoji: c.emoji as string }));
  return (
    <ConfirmProvider>
    <CategoriesProvider custom={custom}>
    <div className="mx-auto min-h-dvh max-w-md px-4 pb-40 pt-4 md:ml-60 md:max-w-5xl md:px-10 md:pb-24 md:pt-8">
      <header className="mb-5 flex items-center justify-between">
        <span className="md:hidden"><Logo /></span>
        <span className="hidden text-sm text-mute md:block">Olá, <b className="font-semibold text-ink">{me.name}</b></span>
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-blush px-3 py-1 text-xs font-bold text-[#14161c]"><span className="min-[380px]:hidden">exemplo</span><span className="hidden min-[380px]:inline">dados de exemplo</span></span>
          <span className="md:hidden"><ThemeToggle compact /></span>
        </span>
      </header>
      {children}
      <AddButton members={members} meId={me.id} />
      <Nav />
      <Tour />
    </div>
    </CategoriesProvider>
    </ConfirmProvider>
  );
}

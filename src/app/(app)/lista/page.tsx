import { getContext } from "@/lib/data";
import ShoppingList from "@/components/ShoppingList";

export default async function Lista() {
  const { sb, me, members } = await getContext();
  const { data } = await sb.from("shopping_items").select("id,name,price,checked").order("created_at", { ascending: false });
  const items = (data ?? []).map((i) => ({ id: i.id as string, name: i.name as string, price: i.price === null ? null : Number(i.price), checked: !!i.checked }));
  return <ShoppingList members={members} meId={me.id} initial={items} />;
}

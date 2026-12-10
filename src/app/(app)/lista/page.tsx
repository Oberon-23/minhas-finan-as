import { getContext } from "@/lib/data";
import ShoppingList from "@/components/ShoppingList";

export default async function Lista() {
  const { me, members } = await getContext();
  return <ShoppingList members={members} meId={me.id} />;
}

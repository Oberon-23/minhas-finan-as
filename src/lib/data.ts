import { store, ME_ID } from "./store";
import type { Profile } from "./types";

export async function getContext() {
  const sb = store;
  const { data: members } = await sb.from("profiles").select("id,name,household_id").order("created_at");
  const list = (members ?? []) as Profile[];
  const me = list.find((p) => p.id === ME_ID) ?? list[0];
  return { sb, me, members: list, householdId: me.household_id };
}

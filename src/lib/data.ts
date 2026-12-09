import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import type { Profile } from "./types";

export async function getContext() {
  const sb = await supabaseServer();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data: members } = await sb.from("profiles").select("id,name,household_id").order("created_at");
  const list = (members ?? []) as Profile[];
  const me = list.find((p) => p.id === auth.user!.id);
  if (!me) redirect("/login");
  return { sb, me, members: list, householdId: me.household_id };
}

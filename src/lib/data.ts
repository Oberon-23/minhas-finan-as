import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile } from "./types";

export const getContext = cache(async () => {
  const sb = await createClient();
  const { data: { session } } = await sb.auth.getSession(); // o middleware já validou o usuário
  if (!session) redirect("/login");
  const { data: members } = await sb.from("profiles").select("id,name,household_id").order("created_at");
  const list = (members ?? []) as Profile[];
  const me = list.find((p) => p.id === session.user.id);
  if (!me) redirect("/login?erro=perfil");
  return { sb, me, members: list, householdId: me.household_id };
});

/** Renda fixa do casal (salário e VA/VR), guardada no banco e igual para os dois. */
export async function readFixed(): Promise<{ salary: number; benefit: number }> {
  const { sb, householdId } = await getContext();
  const { data } = await sb.from("household_settings").select("salary,benefit").eq("household_id", householdId).maybeSingle();
  return { salary: Number(data?.salary ?? 0), benefit: Number(data?.benefit ?? 0) };
}

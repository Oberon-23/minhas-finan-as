import { cookies } from "next/headers";
import { store, ME_ID } from "./store";
import type { Profile } from "./types";

export async function getContext() {
  const sb = store;
  const { data: members } = await sb.from("profiles").select("id,name,household_id").order("created_at");
  const list = (members ?? []) as Profile[];
  const me = list.find((p) => p.id === ME_ID) ?? list[0];
  return { sb, me, members: list, householdId: me.household_id };
}

/** Renda fixa do casal (salário e VA/VR). Fica num cookie do aparelho, que funciona em qualquer servidor, até termos banco de dados. */
export const FIXED_COOKIE = "cc-fixed";
export async function readFixed(): Promise<{ salary: number; benefit: number }> {
  const raw = (await cookies()).get(FIXED_COOKIE)?.value;
  const base = { salary: 8500, benefit: 0 };
  if (!raw) return base;
  try {
    const j = JSON.parse(decodeURIComponent(raw));
    const ok = (n: unknown, d: number) => (typeof n === "number" && n >= 0 && n <= 10_000_000 ? n : d);
    return { salary: ok(j.salary, base.salary), benefit: ok(j.benefit, base.benefit) };
  } catch { return base; }
}

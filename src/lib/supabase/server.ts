import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Sem "manter conectado", a sessão vira cookie de sessão (some ao fechar o navegador). */
export const KEEP_COOKIE = "cc-keep";
export const sessionOnly = <T extends { maxAge?: number; expires?: Date }>(o: T): T => { const { maxAge: _m, expires: _e, ...rest } = o; return rest as T; };

export async function createClient() {
  const jar = await cookies();
  const keep = jar.get(KEEP_COOKIE)?.value !== "0";
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => jar.set(name, value, keep ? options : sessionOnly(options ?? {}))); } catch { /* em páginas só leitura o middleware renova a sessão */ }
      },
    },
  });
}

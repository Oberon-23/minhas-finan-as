import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { KEEP_COOKIE, sessionOnly } from "@/lib/supabase/server";

/** Renova a sessão e manda quem não entrou para a tela de login. */
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const keep = req.cookies.get(KEEP_COOKIE)?.value !== "0";
  const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, keep ? options : sessionOnly(options ?? {})));
      },
    },
  });
  const { data: { user } } = await sb.auth.getUser();
  // quem entrou sem "manter conectado": transforma os cookies da sessão em cookies de sessão do navegador
  if (!keep) req.cookies.getAll().filter((c) => c.name.startsWith("sb-")).forEach((c) => res.cookies.set(c.name, c.value, { path: "/", sameSite: "lax" }));
  if (!user && !req.nextUrl.pathname.startsWith("/login") && !req.nextUrl.pathname.startsWith("/auth/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest|sw\\.js|icons?/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|json|webmanifest|js|css|woff2?)$).*)"],
};

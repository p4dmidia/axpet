import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getRuntimeEnv } from "@/lib/env";

type CookieToSet = { name: string; value: string; options?: CookieOptions };

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = getRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key = getRuntimeEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (!url || !key || key.includes("sua_chave")) {
    return supabaseResponse;
  }

  // Otimização: se não há cookie de sessão do Supabase ou é apenas prefetch do Next.js,
  // evita round-trip desnecessário ao servidor Auth em toda navegação.
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (isPrefetch || !hasAuthCookie) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // getSession() lê o cookie localmente (0ms) e só chama a rede do Supabase Auth
  // quando o access_token realmente precisa ser renovado (~1x por hora).
  // A validação segura do JWT no servidor continua sendo feita por getUser() nas rotas e Server Components.
  await supabase.auth.getSession();

  return supabaseResponse;
}

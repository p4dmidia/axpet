import { createBrowserClient } from "@supabase/ssr";

declare global {
  interface Window {
    __AXPET_ENV__?: {
      NEXT_PUBLIC_SUPABASE_URL?: string;
      NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
      NEXT_PUBLIC_APP_URL?: string;
    };
  }
}

export function createClient() {
  const runtimeEnv =
    typeof window !== "undefined" ? window.__AXPET_ENV__ : undefined;

  const url =
    runtimeEnv?.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    runtimeEnv?.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY não configuradas."
    );
  }

  return createBrowserClient(url, key);
}

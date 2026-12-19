import { getCloudflareContext } from "@opennextjs/cloudflare";

export type RuntimeEnvKey =
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "NEXT_PUBLIC_APP_URL"
  | "ASAAS_API_KEY"
  | "ASAAS_ENV"
  | "ASAAS_WEBHOOK_TOKEN"
  | "GEMINI_API_KEY"
  | "RESEND_API_KEY"
  | "CRON_SECRET"
  | "MELHOR_ENVIO_TOKEN"
  | "MELHOR_ENVIO_ENV"
  | "ALLOW_SANDBOX";

export function getRuntimeEnv(key: RuntimeEnvKey): string | undefined {
  try {
    const ctx = getCloudflareContext();
    const env = ctx?.env as Record<string, unknown> | undefined;
    const value = env?.[key];
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
  } catch {
    // Fallback para process.env quando fora do runtime Cloudflare (ex.: next dev / build)
  }

  const fallback = process.env[key];
  return typeof fallback === "string" && fallback.length > 0
    ? fallback
    : undefined;
}

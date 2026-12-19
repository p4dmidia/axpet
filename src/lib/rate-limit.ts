import { createAdminClient } from "@/lib/supabase/server";

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();
  return "unknown";
}

/**
 * Aplica limite de requisições via RPC atômica `check_rate_limit` no Supabase.
 * Retorna `true` se permitido, `false` se o limite foi excedido.
 * Em caso de tabela/função ainda não instalada, falha aberto (retorna `true`).
 */
export async function checkRateLimit({
  bucket,
  maxHits,
  windowSeconds,
}: {
  bucket: string;
  maxHits: number;
  windowSeconds: number;
}): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_bucket: bucket,
      p_max_hits: maxHits,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      return true;
    }
    return Boolean(data);
  } catch {
    return true;
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const trackSchema = z.object({
  campaignId: z.string().uuid(),
  event: z.enum(["impression", "click"]),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const burstAllowed = await checkRateLimit({
      bucket: `adtrack:burst:${ip}`,
      maxHits: 120,
      windowSeconds: 600,
    });
    if (!burstAllowed) {
      return NextResponse.json(
        { ok: false, error: "Muitas requisições em pouco tempo." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const admin = createAdminClient();
    const { campaignId, event } = parsed.data;

    // Máximo de 1 impressão e 1 clique por campanha, por IP, a cada 30 minutos
    const uniqueHit = await checkRateLimit({
      bucket: `adtrack:${campaignId}:${event}:${ip}`,
      maxHits: 1,
      windowSeconds: 1800,
    });
    if (!uniqueHit) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }

    const { data: camp } = await admin
      .from("ad_campaigns")
      .select("id, impressions_count, clicks_count")
      .eq("id", campaignId)
      .maybeSingle();

    if (!camp) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const patch =
      event === "click"
        ? { clicks_count: Number(camp.clicks_count || 0) + 1 }
        : { impressions_count: Number(camp.impressions_count || 0) + 1 };

    await admin.from("ad_campaigns").update(patch).eq("id", campaignId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";

const trackSchema = z.object({
  campaignId: z.string().uuid(),
  event: z.enum(["impression", "click"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const admin = createAdminClient();
    const { campaignId, event } = parsed.data;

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

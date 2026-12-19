import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const createCampaignSchema = z.object({
  placementSlug: z.enum([
    "home_banner",
    "home_featured",
    "search_top",
    "shop_featured",
    "feed_native",
    "stories_native",
    "reels_native",
  ]),
  targetType: z.enum(["provider", "product"]).default("provider"),
  targetId: z.string().uuid().optional().nullable(),
  title: z.string().trim().max(120).optional().default(""),
  headline: z.string().trim().max(140).optional().default(""),
  targetCity: z.string().trim().max(80).optional().default(""),
  targetSpecies: z
    .enum(["all", "dog", "cat", "bird", "other"])
    .optional()
    .default("all"),
  days: z.number().int().min(1).max(90),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const [{ data: provider }, { data: placement }] = await Promise.all([
      admin
        .from("providers")
        .select("id, business_name, ad_credits_balance, is_featured_until")
        .eq("user_id", user.id)
        .maybeSingle(),
      admin
        .from("ad_placements")
        .select("slug, name, credits_per_day, is_active")
        .eq("slug", parsed.data.placementSlug)
        .eq("is_active", true)
        .maybeSingle(),
    ]);

    if (!provider) {
      return NextResponse.json(
        { error: "Perfil profissional/empresa não encontrado." },
        { status: 403 }
      );
    }
    if (!placement) {
      return NextResponse.json(
        { error: "Espaço de destaque não disponível no momento." },
        { status: 404 }
      );
    }

    const totalCredits =
      Math.max(0, Number(placement.credits_per_day || 0)) * parsed.data.days;
    const currentBalance = Number(provider.ad_credits_balance || 0);

    if (currentBalance < totalCredits) {
      return NextResponse.json(
        {
          error: `Saldo insuficiente! Esta campanha custa ${totalCredits} créditos e você tem ${currentBalance}.`,
        },
        { status: 409 }
      );
    }

    const now = Date.now();
    const endsAtIso = new Date(
      now + parsed.data.days * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: campaign, error: campErr } = await admin
      .from("ad_campaigns")
      .insert({
        provider_id: provider.id,
        placement_slug: placement.slug,
        target_type: parsed.data.targetType,
        target_id: parsed.data.targetId || provider.id,
        title: parsed.data.title || provider.business_name,
        headline: parsed.data.headline,
        target_city: parsed.data.targetCity,
        target_species: parsed.data.targetSpecies,
        days: parsed.data.days,
        credits_spent: totalCredits,
        status: "active",
        starts_at: new Date(now).toISOString(),
        ends_at: endsAtIso,
      })
      .select("id")
      .single();

    if (campErr || !campaign) {
      return NextResponse.json(
        { error: "Erro ao criar campanha: " + (campErr?.message ?? "") },
        { status: 500 }
      );
    }

    const nextBalance = currentBalance - totalCredits;
    const currentFeaturedMs = provider.is_featured_until
      ? new Date(provider.is_featured_until).getTime()
      : 0;
    const nextFeaturedUntil =
      new Date(endsAtIso).getTime() > currentFeaturedMs
        ? endsAtIso
        : provider.is_featured_until;

    await admin
      .from("providers")
      .update({
        ad_credits_balance: nextBalance,
        is_featured_until: nextFeaturedUntil,
      })
      .eq("id", provider.id);

    if (totalCredits > 0) {
      await admin.from("ad_credit_transactions").insert({
        provider_id: provider.id,
        campaign_id: campaign.id,
        kind: "spend",
        credits_delta: -totalCredits,
        description: `Destaque "${placement.name}" por ${parsed.data.days} dia(s)`,
      });
    }

    return NextResponse.json({
      campaignId: campaign.id,
      newBalance: nextBalance,
      endsAt: endsAtIso,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Erro ao ativar destaque.",
      },
      { status: 500 }
    );
  }
}

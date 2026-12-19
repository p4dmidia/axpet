import { requireProviderContext } from "@/lib/provider-auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  ProviderAdsClient,
  type ProviderAdTxRow,
  type ProviderCampaignRow,
} from "@/components/panel/ProviderAdsClient";
import type {
  AdPackageRow,
  AdPlacementRow,
} from "@/components/admin/AdminAdsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Anúncios e Destaques — Painel AXPET",
};

export default async function PainelAnunciosPage() {
  const { provider } = await requireProviderContext();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const [
    { data: provRow },
    { data: pkgs },
    { data: placements },
    { data: prods },
    { data: campaigns },
    { data: txs },
  ] = await Promise.all([
    adminClient
      .from("providers")
      .select("ad_credits_balance")
      .eq("id", provider.id)
      .single(),
    supabase
      .from("ad_credit_packages")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("ad_placements")
      .select("*")
      .eq("is_active", true)
      .order("slug", { ascending: true }),
    supabase
      .from("products")
      .select("id, name")
      .eq("provider_id", provider.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("ad_campaigns")
      .select(
        "id, placement_slug, target_type, title, headline, target_city, target_species, days, credits_spent, impressions_count, clicks_count, status, ends_at"
      )
      .eq("provider_id", provider.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("ad_credit_transactions")
      .select("id, kind, credits_delta, description, created_at")
      .eq("provider_id", provider.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <ProviderAdsClient
      creditsBalance={Number(provRow?.ad_credits_balance || 0)}
      packages={((pkgs ?? []) as AdPackageRow[]).map((p) => ({
        ...p,
        credits: Number(p.credits),
        price: Number(p.price),
      }))}
      placements={((placements ?? []) as AdPlacementRow[]).map((pl) => ({
        ...pl,
        credits_per_day: Number(pl.credits_per_day),
      }))}
      products={(prods ?? []) as { id: string; name: string }[]}
      campaigns={(campaigns ?? []) as ProviderCampaignRow[]}
      transactions={(txs ?? []) as ProviderAdTxRow[]}
    />
  );
}

import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  AdminAdsClient,
  type AdPackageRow,
  type AdPlacementRow,
  type AdminCampaignItem,
} from "@/components/admin/AdminAdsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Anúncios e Créditos — Admin AXPET",
};

export default async function AdminAnunciosPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const [{ data: pkgs }, { data: placements }, { data: campaigns }] =
    await Promise.all([
      supabase
        .from("ad_credit_packages")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase.from("ad_placements").select("*").order("slug", { ascending: true }),
      supabase
        .from("ad_campaigns")
        .select(
          "id, placement_slug, target_type, title, headline, target_city, target_species, days, credits_spent, impressions_count, clicks_count, status, ends_at, providers(business_name)"
        )
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const formattedCampaigns: AdminCampaignItem[] = (campaigns ?? []).map((c) => {
    const prov = c.providers as unknown as { business_name?: string } | null;
    return {
      id: c.id as string,
      provider_name: prov?.business_name ?? "Empresa",
      placement_slug: c.placement_slug as string,
      target_type: c.target_type as string,
      title: (c.title as string) || "",
      headline: (c.headline as string) || "",
      target_city: (c.target_city as string) || "",
      target_species: (c.target_species as string) || "all",
      days: Number(c.days || 1),
      credits_spent: Number(c.credits_spent || 0),
      impressions_count: Number(c.impressions_count || 0),
      clicks_count: Number(c.clicks_count || 0),
      status: c.status as string,
      ends_at: c.ends_at as string,
    };
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Anúncios e Destaques por Créditos
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Configure o custo em créditos por dia de cada espaço e os pacotes à
          venda para empresas e profissionais.
        </p>
      </div>

      <AdminAdsClient
        initialPackages={((pkgs ?? []) as AdPackageRow[]).map((p) => ({
          ...p,
          credits: Number(p.credits),
          price: Number(p.price),
        }))}
        initialPlacements={((placements ?? []) as AdPlacementRow[]).map((pl) => ({
          ...pl,
          credits_per_day: Number(pl.credits_per_day),
        }))}
        initialCampaigns={formattedCampaigns}
      />
    </div>
  );
}

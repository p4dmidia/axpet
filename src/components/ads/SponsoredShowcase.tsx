import { MapPin, Sparkles, Star, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TrackedAdLink } from "@/components/ads/TrackedAdLink";

export async function SponsoredShowcase({
  placementSlug,
  heading,
}: {
  placementSlug: "home_banner" | "home_featured" | "search_top" | "shop_featured";
  heading: string;
}) {
  try {
    const supabase = await createClient();
    const [{ data: placement }, { data }] = await Promise.all([
      supabase
        .from("ad_placements")
        .select("max_slots, is_active")
        .eq("slug", placementSlug)
        .maybeSingle(),
      supabase
        .from("ad_campaigns")
        .select(
          "id, title, headline, target_type, target_id, impressions_count, providers(id, business_name, slug, logo_url, address_city, address_state, rating_avg, approval_status)"
        )
        .eq("placement_slug", placementSlug)
        .eq("status", "active")
        .gte("ends_at", new Date().toISOString())
        // Rotação justa: campanhas com menos visualizações aparecem primeiro
        .order("impressions_count", { ascending: true })
        .limit(8),
    ]);

    if (placement && !placement.is_active) return null;
    const maxSlots = Math.max(1, Number(placement?.max_slots ?? 4));

    const items = (data ?? [])
      .filter((row) => {
        const prov = row.providers as unknown as {
          approval_status?: string;
        } | null;
        return prov?.approval_status === "approved";
      })
      .slice(0, maxSlots);

    if (items.length === 0) return null;

    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display inline-flex items-center gap-2 text-lg font-extrabold text-[#5B1A7E]">
            <Sparkles className="h-5 w-5 text-[#FF7A00]" />
            {heading}
          </h2>
          <span className="rounded-full bg-[#FFF7E6] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9A6B00]">
            Patrocinado
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
          {items.map((row) => {
            const prov = row.providers as unknown as {
              business_name: string;
              slug: string;
              logo_url: string | null;
              address_city: string | null;
              address_state: string | null;
              rating_avg: number | null;
            };
            const href =
              row.target_type === "product" && row.target_id
                ? `/loja/produto/${row.target_id}`
                : `/profissional/${prov.slug}`;

            return (
              <TrackedAdLink
                key={row.id}
                campaignId={row.id as string}
                href={href}
                className="card-axpet flex min-w-[240px] shrink-0 items-center gap-3 border-2 border-[#FFB800]/45 bg-gradient-to-br from-white to-[#FFFBF2] p-3.5 transition-transform hover:-translate-y-0.5 sm:min-w-0"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#EFE6F7]">
                  {prov.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prov.logo_url}
                      alt={prov.business_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-6 w-6 text-[#5B1A7E]/60" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-[#3D0F57]">
                    {prov.business_name}
                  </p>
                  {row.headline && (
                    <p className="truncate text-[11px] font-bold text-[#FF7A00]">
                      {row.headline as string}
                    </p>
                  )}
                  <p className="flex items-center gap-1 truncate text-[11px] text-[#6E6A78]">
                    <MapPin className="h-3 w-3 text-[#FF7A00]" />
                    {[prov.address_city, prov.address_state]
                      .filter(Boolean)
                      .join("/") || "Brasil"}
                    {Number(prov.rating_avg || 0) > 0 && (
                      <span className="ml-1 inline-flex items-center gap-0.5 font-bold text-[#9A6B00]">
                        <Star className="h-3 w-3 fill-[#FFB800] text-[#FFB800]" />
                        {Number(prov.rating_avg).toFixed(1)}
                      </span>
                    )}
                  </p>
                </div>
              </TrackedAdLink>
            );
          })}
        </div>
      </section>
    );
  } catch {
    return null;
  }
}

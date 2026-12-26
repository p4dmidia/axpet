import { createClient } from "@/lib/supabase/server";
import {
  ServicesExplorer,
  type SearchCategory,
  type SearchProviderItem,
} from "@/components/search/ServicesExplorer";
import { SponsoredShowcase } from "@/components/ads/SponsoredShowcase";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Buscar Serviços Pet — AXPET",
};

export default async function ServicosPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categoria?: string;
    tipo?: string;
    perto?: string;
  }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [
    settingsRes,
    categoriesRes,
    providersRes,
    servicesRes,
    provCatsRes,
    availRes,
  ] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("default_search_radius_km")
      .eq("id", 1)
      .maybeSingle(),
    supabase
      .from("categories")
      .select("*")
      .eq("kind", "service")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("providers")
      .select(
        "id, slug, type, business_name, description, logo_url, address_neighborhood, address_city, address_state, latitude, longitude, serves_at_home, rating_avg, rating_count"
      )
      .eq("approval_status", "approved"),
    supabase
      .from("services")
      .select("provider_id, name, price, category_id, categories(slug, name)")
      .eq("is_active", true),
    supabase
      .from("provider_categories")
      .select("provider_id, categories(slug, name)"),
    supabase
      .from("provider_availability")
      .select("provider_id, day_of_week")
      .eq("is_active", true),
  ]);

  const defaultRadius = Number(settingsRes.data?.default_search_radius_km ?? 15);
  const rawCats = (categoriesRes.data ?? []) as Array<{
    id: string;
    name: string;
    slug: string;
    parent_id?: string | null;
  }>;
  const catById = new Map(rawCats.map((c) => [c.id, c]));
  const categories: SearchCategory[] = rawCats.map((c) => {
    const parent = c.parent_id ? catById.get(c.parent_id) : null;
    return {
      id: c.id,
      name: parent ? `${parent.name} → ${c.name}` : c.name,
      slug: c.slug,
    };
  });

  const servicesByProvider = new Map<string, { name: string; price: number }[]>();
  for (const s of servicesRes.data ?? []) {
    const arr = servicesByProvider.get(s.provider_id) ?? [];
    arr.push({ name: s.name, price: Number(s.price) });
    servicesByProvider.set(s.provider_id, arr);
  }

  const catsByProvider = new Map<string, { slugs: string[]; names: string[] }>();
  for (const row of provCatsRes.data ?? []) {
    const cat = row.categories as unknown as { slug: string; name: string } | null;
    if (!cat) continue;
    const entry = catsByProvider.get(row.provider_id) ?? { slugs: [], names: [] };
    if (!entry.slugs.includes(cat.slug)) entry.slugs.push(cat.slug);
    if (!entry.names.includes(cat.name)) entry.names.push(cat.name);
    catsByProvider.set(row.provider_id, entry);
  }
  for (const s of servicesRes.data ?? []) {
    const cat = s.categories as unknown as { slug: string; name: string } | null;
    if (!cat) continue;
    const entry = catsByProvider.get(s.provider_id) ?? { slugs: [], names: [] };
    if (!entry.slugs.includes(cat.slug)) entry.slugs.push(cat.slug);
    if (!entry.names.includes(cat.name)) entry.names.push(cat.name);
    // Se for subcategoria, inclui também a categoria pai para o filtro da pai encontrar
    const rawCat = s.category_id ? catById.get(s.category_id) : null;
    const parent = rawCat?.parent_id ? catById.get(rawCat.parent_id) : null;
    if (parent) {
      if (!entry.slugs.includes(parent.slug)) entry.slugs.push(parent.slug);
      if (!entry.names.includes(parent.name)) entry.names.push(parent.name);
    }
    catsByProvider.set(s.provider_id, entry);
  }

  const daysByProvider = new Map<string, number[]>();
  for (const row of availRes.data ?? []) {
    const arr = daysByProvider.get(row.provider_id) ?? [];
    if (!arr.includes(row.day_of_week)) arr.push(row.day_of_week);
    daysByProvider.set(row.provider_id, arr);
  }

  const enrichedProviders: SearchProviderItem[] = (providersRes.data ?? []).map(
    (p) => {
      const srvs = servicesByProvider.get(p.id) ?? [];
      const minPrice =
        srvs.length > 0 ? Math.min(...srvs.map((s) => s.price)) : null;
      const catInfo = catsByProvider.get(p.id) ?? { slugs: [], names: [] };

      return {
        id: p.id,
        slug: p.slug,
        type: p.type as "professional" | "company",
        business_name: p.business_name,
        description: p.description,
        logo_url: p.logo_url,
        address_neighborhood: p.address_neighborhood,
        address_city: p.address_city,
        address_state: p.address_state,
        latitude: p.latitude,
        longitude: p.longitude,
        serves_at_home: p.serves_at_home,
        rating_avg: Number(p.rating_avg || 0),
        rating_count: p.rating_count ?? 0,
        categorySlugs: catInfo.slugs,
        categoryNames: catInfo.names,
        serviceNames: srvs.map((s) => s.name),
        minPrice,
        availableDays: daysByProvider.get(p.id) ?? [],
      };
    }
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Serviços e Profissionais Pet
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Encontre veterinários, banho e tosa, passeadores, adestradores e
          petshops avaliados perto de você.
        </p>
      </div>

      <SponsoredShowcase
        placementSlug="search_top"
        heading="Profissionais em Destaque"
      />

      <ServicesExplorer
        providers={enrichedProviders}
        categories={categories}
        defaultSearchRadiusKm={defaultRadius}
        initialQuery={sp.q ?? ""}
        initialCategory={sp.categoria ?? ""}
        initialType={sp.tipo ?? "all"}
        initialNearMe={sp.perto === "1"}
      />
    </div>
  );
}

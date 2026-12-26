import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import { formatHierarchicalCategories } from "@/lib/categories";
import {
  ServicesManager,
  type CategoryOption,
  type ServiceItem,
} from "@/components/panel/ServicesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meus Serviços — Painel AXPET",
};

export default async function PainelServicosPage() {
  const { provider } = await requireProviderContext();
  const supabase = await createClient();

  const [{ data: categories }, { data: services }] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("kind", "service")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("services")
      .select(
        "id, category_id, name, description, price, duration_minutes, serves_at_home, is_active"
      )
      .eq("provider_id", provider.id)
      .order("created_at", { ascending: false }),
  ]);

  const formattedCats: CategoryOption[] = formatHierarchicalCategories(
    (categories ?? []).map((c) => ({
      id: c.id as string,
      name: c.name as string,
      slug: c.slug as string,
      parent_id: (c.parent_id as string | null | undefined) ?? null,
    }))
  ).map((c) => ({ id: c.id, name: c.name }));

  return (
    <ServicesManager
      providerId={provider.id}
      categories={formattedCats}
      initialServices={(services as ServiceItem[] | null) ?? []}
    />
  );
}

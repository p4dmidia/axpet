import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  CategoriesManager,
  type AdminCategoryRow,
} from "@/components/admin/CategoriesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Categorias e Comissões — Admin AXPET",
};

export default async function AdminCategoriasPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const normalized: AdminCategoryRow[] = (data ?? []).map((row) => ({
    id: row.id as string,
    kind: row.kind as "service" | "product",
    name: row.name as string,
    slug: row.slug as string,
    commission_percent: Number(row.commission_percent ?? 0),
    sort_order: Number(row.sort_order ?? 0),
    is_active: Boolean(row.is_active),
    parent_id: (row.parent_id as string | null | undefined) ?? null,
  }));

  return <CategoriesManager initialCategories={normalized} />;
}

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
    .select("id, kind, name, slug, commission_percent, sort_order, is_active")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  return (
    <CategoriesManager
      initialCategories={(data as AdminCategoryRow[] | null) ?? []}
    />
  );
}

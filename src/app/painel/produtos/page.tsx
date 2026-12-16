import { redirect } from "next/navigation";
import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import {
  ProductsManager,
  type ProductCategoryOpt,
  type ProductRow,
} from "@/components/panel/ProductsManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meus Produtos — Painel AXPET",
};

export default async function PainelProdutosPage() {
  const { user, provider } = await requireProviderContext();
  if (provider.type !== "company") {
    redirect("/painel");
  }

  const supabase = await createClient();
  const [catsRes, prodsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name")
      .eq("kind", "product")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, category_id, name, description, price, promo_price, stock_qty, image_urls, is_active, allows_subscription, subscription_discount_percent, is_cachiblack, cachiblack_price, cachiblack_ends_at"
      )
      .eq("provider_id", provider.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <ProductsManager
      userId={user.userId}
      providerId={provider.id}
      categories={(catsRes.data as ProductCategoryOpt[] | null) ?? []}
      initialProducts={(prodsRes.data as ProductRow[] | null) ?? []}
    />
  );
}

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatHierarchicalCategories } from "@/lib/categories";
import {
  ShopCatalog,
  type ShopCategoryOpt,
  type ShopProductCard,
} from "@/components/shop/ShopCatalog";
import { SponsoredShowcase } from "@/components/ads/SponsoredShowcase";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "E-commerce Pet — Loja AXPET",
};

export default async function LojaPage() {
  const supabase = await createClient();

  const [catsRes, prodsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("kind", "product")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, name, description, price, promo_price, stock_qty, image_urls, categories(slug, name), providers(business_name, slug, approval_status)"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
  ]);

  const formattedCategories: ShopCategoryOpt[] = formatHierarchicalCategories(
    (catsRes.data ?? []).map((c) => ({
      id: c.id as string,
      name: c.name as string,
      slug: c.slug as string,
      parent_id: (c.parent_id as string | null | undefined) ?? null,
    }))
  ).map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  const products: ShopProductCard[] = (prodsRes.data ?? [])
    .filter((row) => {
      const prov = row.providers as unknown as {
        approval_status?: string;
      } | null;
      return prov?.approval_status === "approved";
    })
    .map((row) => {
      const cat = row.categories as unknown as {
        slug: string;
        name: string;
      } | null;
      const prov = row.providers as unknown as {
        business_name: string;
        slug: string;
      } | null;
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        promo_price: row.promo_price !== null ? Number(row.promo_price) : null,
        stock_qty: row.stock_qty,
        image_url: row.image_urls?.[0] ?? null,
        category_slug: cat?.slug ?? "",
        category_name: cat?.name ?? "Produto",
        provider_name: prov?.business_name ?? "Loja AXPET",
        provider_slug: prov?.slug ?? "",
      };
    });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
            Loja AXPET
          </h1>
          <p className="mt-1 text-sm text-[#6E6A78]">
            Produtos de petshops e clínicas verificadas com retirada ou entrega
            local.
          </p>
        </div>

        <Link
          href="/carrinho"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#EFE6F7] px-5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
        >
          <ShoppingBag className="h-4 w-4" />
          Ver carrinho
        </Link>
      </div>

      <SponsoredShowcase
        placementSlug="shop_featured"
        heading="Lojas e Produtos em Destaque"
      />

      <ShopCatalog
        products={products}
        categories={formattedCategories}
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Package, Search, Store, Tag } from "lucide-react";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { AddToCartButton } from "@/components/shop/AddToCartButton";

export interface ShopProductCard {
  id: string;
  name: string;
  description: string | null;
  price: number;
  promo_price: number | null;
  stock_qty: number;
  image_url: string | null;
  category_slug: string;
  category_name: string;
  provider_name: string;
  provider_slug: string;
}

export interface ShopCategoryOpt {
  id: string;
  name: string;
  slug: string;
}

export function ShopCatalog({
  products,
  categories,
}: {
  products: ShopProductCard[];
  categories: ShopCategoryOpt[];
}) {
  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [onlyPromo, setOnlyPromo] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.description ?? ""} ${p.provider_name} ${
          p.category_name
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categorySlug && p.category_slug !== categorySlug) return false;
      if (onlyPromo && !(p.promo_price && p.promo_price < p.price)) return false;
      return true;
    });
  }, [products, query, categorySlug, onlyPromo]);

  return (
    <div className="space-y-6">
      <div className="card-axpet space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#FF7A00]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar ração, petiscos, brinquedos, higiene..."
              className="h-11 w-full rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-4 pl-11 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[#FFB800]/40 bg-[#FFF7E6] px-4 py-2 text-xs font-bold text-[#9A6B00]">
            <input
              type="checkbox"
              checked={onlyPromo}
              onChange={(e) => setOnlyPromo(e.target.checked)}
              className="accent-[#FF7A00]"
            />
            <Tag className="h-3.5 w-3.5" />
            Apenas promoções
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategorySlug("")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer",
              categorySlug === ""
                ? "bg-[#5B1A7E] text-white"
                : "bg-[#EFE6F7] text-[#5B1A7E]"
            )}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                setCategorySlug(categorySlug === cat.slug ? "" : cat.slug)
              }
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer",
                categorySlug === cat.slug
                  ? "bg-brand-orange-gradient text-white"
                  : "bg-[#FBF8FD] text-[#5B1A7E] border border-[#5B1A7E]/15"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
          Nenhum produto encontrado com esses filtros.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p) => {
            const hasPromo = p.promo_price !== null && p.promo_price < p.price;
            return (
              <div
                key={p.id}
                className="card-axpet flex flex-col justify-between overflow-hidden transition-transform hover:-translate-y-1"
              >
                <div>
                  <Link
                    href={`/loja/produto/${p.id}`}
                    className="relative block h-44 bg-[#EFE6F7]"
                  >
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#5B1A7E]/40">
                        <Package className="h-12 w-12" />
                      </div>
                    )}
                    {hasPromo && (
                      <span className="absolute top-2 left-2 rounded-full bg-[#FFB800] px-2.5 py-0.5 text-[10px] font-extrabold text-[#3D0F57]">
                        OFERTA
                      </span>
                    )}
                  </Link>

                  <div className="p-4 pb-2">
                    <span className="text-[11px] font-bold text-[#6E6A78]">
                      {p.category_name}
                    </span>
                    <Link
                      href={`/loja/produto/${p.id}`}
                      className="font-display mt-0.5 block line-clamp-2 text-base font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
                    >
                      {p.name}
                    </Link>
                    <Link
                      href={`/profissional/${p.provider_slug}`}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#6E6A78] hover:text-[#5B1A7E]"
                    >
                      <Store className="h-3 w-3 text-[#FF7A00]" />
                      {p.provider_name}
                    </Link>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                        {formatCurrencyBRL(hasPromo ? p.promo_price! : p.price)}
                      </span>
                      {hasPromo && (
                        <span className="text-xs text-[#6E6A78] line-through">
                          {formatCurrencyBRL(p.price)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-2">
                  <AddToCartButton
                    productId={p.id}
                    stockQty={p.stock_qty}
                    compact
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

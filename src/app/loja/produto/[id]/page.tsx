import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Package, Store, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyBRL } from "@/lib/utils";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { ProductSubscriptionBox } from "@/components/shop/ProductSubscriptionBox";

export const dynamic = "force-dynamic";

export default async function ProdutoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    {
      data: { user },
    },
    { data: product },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("products")
      .select(
        "id, name, description, price, promo_price, stock_qty, image_urls, is_active, allows_subscription, subscription_discount_percent, categories(name), providers(business_name, slug, offers_pickup, offers_local_delivery, local_delivery_fee, address_city, address_state)"
      )
      .eq("id", id)
      .maybeSingle(),
  ]);

  if (!product || !product.is_active) {
    notFound();
  }

  const cat = product.categories as unknown as { name: string } | null;
  const prov = product.providers as unknown as {
    business_name: string;
    slug: string;
    offers_pickup: boolean;
    offers_local_delivery: boolean;
    local_delivery_fee: number;
    address_city: string | null;
    address_state: string | null;
  } | null;

  const hasPromo =
    product.promo_price !== null &&
    Number(product.promo_price) < Number(product.price);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <Link
        href="/loja"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para a Loja
      </Link>

      <div className="card-axpet grid gap-6 p-6 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-[#EFE6F7]">
          {product.image_urls?.[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image_urls[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#5B1A7E]/40">
              <Package className="h-16 w-16" />
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <span className="inline-block rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E]">
              {cat?.name ?? "Produto Pet"}
            </span>
            <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold text-[#FF7A00]">
                {formatCurrencyBRL(
                  hasPromo ? Number(product.promo_price) : Number(product.price)
                )}
              </span>
              {hasPromo && (
                <span className="text-base text-[#6E6A78] line-through">
                  {formatCurrencyBRL(Number(product.price))}
                </span>
              )}
            </div>

            {product.description && (
              <p className="text-sm leading-relaxed text-[#2B2B33]">
                {product.description}
              </p>
            )}

            {prov && (
              <div className="space-y-1.5 rounded-2xl bg-[#FBF8FD] p-4 text-xs">
                <Link
                  href={`/profissional/${prov.slug}`}
                  className="inline-flex items-center gap-1.5 font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
                >
                  <Store className="h-4 w-4 text-[#FF7A00]" />
                  Vendido por {prov.business_name}
                </Link>
                <p className="flex items-center gap-1.5 text-[#6E6A78]">
                  <Truck className="h-4 w-4 text-[#5B1A7E]" />
                  {prov.offers_pickup ? "Retirada na loja grátis" : ""}
                  {prov.offers_pickup && prov.offers_local_delivery ? " • " : ""}
                  {prov.offers_local_delivery
                    ? `Entrega local: ${formatCurrencyBRL(
                        Number(prov.local_delivery_fee || 0)
                      )}`
                    : ""}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <AddToCartButton productId={product.id} stockQty={product.stock_qty} />

            {product.allows_subscription && prov && (
              <ProductSubscriptionBox
                productId={product.id}
                basePrice={
                  hasPromo ? Number(product.promo_price) : Number(product.price)
                }
                discountPercent={Number(
                  product.subscription_discount_percent || 0
                )}
                stockQty={product.stock_qty}
                offersPickup={prov.offers_pickup}
                offersLocalDelivery={prov.offers_local_delivery}
                localDeliveryFee={Number(prov.local_delivery_fee || 0)}
                isLoggedIn={Boolean(user)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

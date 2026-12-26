import Link from "next/link";
import { Clock, Flame, Package, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyBRL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Black Pet — Ofertas Relâmpago AXPET",
  description:
    "Ofertas relâmpago exclusivas por tempo limitado em produtos pet selecionados na AXPET.",
};

export default async function CachiblackPage() {
  const supabase = await createClient();

  const [{ data: settings }, { data: products }] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("cachiblack_title, cachiblack_active")
      .eq("id", 1)
      .maybeSingle(),
    supabase
      .from("products")
      .select(
        "id, name, price, promo_price, cachiblack_price, cachiblack_ends_at, stock_qty, image_urls, providers(business_name, slug, approval_status, cashback_percent, loyalty_mode)"
      )
      .eq("is_active", true)
      .eq("is_cachiblack", true)
      .gt("stock_qty", 0)
      .order("cachiblack_ends_at", { ascending: true })
      .limit(48),
  ]);

  const approvedProducts = (products ?? []).filter((row) => {
    const prov = row.providers as unknown as {
      approval_status?: string;
    } | null;
    return prov?.approval_status === "approved";
  });

  const rawTitle = (settings?.cachiblack_title || "").trim();
  const title =
    !rawTitle || rawTitle.toLowerCase().includes("cachiblack")
      ? "Black Pet — Ofertas Relâmpago"
      : rawTitle;
  const isActive = Boolean(settings?.cachiblack_active ?? true);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <section className="rounded-[2rem] bg-gradient-to-r from-[#210730] via-[#3D0F57] to-[#5B1A7E] p-6 text-white shadow-lg sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB800] px-3.5 py-1 text-xs font-extrabold text-[#3D0F57] uppercase">
          <Flame className="h-4 w-4" />
          Ofertas por tempo limitado
        </span>
        <h1 className="font-display mt-3 text-3xl font-extrabold sm:text-5xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-white/85">
          Descontos exclusivos selecionados pelas melhores lojas do ecossistema
          AXPet. Assinantes do{" "}
          <Link href="/carteira" className="font-bold text-[#FFB800] underline">
            Clube AXPet
          </Link>{" "}
          ainda acumulam descontos extras e cashback!
        </p>
      </section>

      {!isActive ? (
        <div className="card-axpet p-10 text-center space-y-3">
          <Sparkles className="mx-auto h-10 w-10 text-[#FF7A00]" />
          <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
            A próxima edição do Black Pet está sendo preparada!
          </h2>
          <Link
            href="/loja"
            className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
          >
            Explorar Loja Pet
          </Link>
        </div>
      ) : approvedProducts.length === 0 ? (
        <div className="card-axpet p-10 text-center space-y-3">
          <Flame className="mx-auto h-10 w-10 text-[#FF7A00]" />
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Nenhuma oferta relâmpago ativa no momento
          </h2>
          <p className="text-sm text-[#6E6A78]">
            As lojas podem incluir produtos nas Ofertas Relâmpago (Black Pet)
            pelo Painel de Produtos.
          </p>
          <Link
            href="/loja"
            className="bg-brand-orange-gradient inline-flex h-10 items-center rounded-full px-5 text-xs font-extrabold text-white"
          >
            Ver todos os produtos da Loja
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {approvedProducts.map((p) => {
            const prov = p.providers as unknown as {
              business_name: string;
              slug: string;
              cashback_percent?: number;
              loyalty_mode?: string;
            } | null;
            const regularPrice = Number(p.price || 0);
            const offerPrice = Number(
              p.cachiblack_price ?? p.promo_price ?? p.price ?? 0
            );
            const discountPct =
              regularPrice > offerPrice
                ? Math.round(((regularPrice - offerPrice) / regularPrice) * 100)
                : 0;

            return (
              <Link
                key={p.id}
                href={`/loja/produto/${p.id}`}
                className="card-axpet group flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
              >
                <div className="relative h-44 bg-[#EFE6F7]">
                  {p.image_urls?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image_urls[0]}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#5B1A7E]/40">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                  {discountPct > 0 && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-[#3D0F57] px-2.5 py-1 text-[11px] font-extrabold text-[#FFB800]">
                      -{discountPct}% OFF
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#6E6A78]">
                      {prov?.business_name ?? "Loja AXPET"}
                    </p>
                    <h2 className="font-display mt-0.5 text-base font-extrabold text-[#3D0F57] group-hover:text-[#5B1A7E]">
                      {p.name}
                    </h2>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                        {formatCurrencyBRL(offerPrice)}
                      </span>
                      {regularPrice > offerPrice && (
                        <span className="text-xs text-[#6E6A78] line-through">
                          {formatCurrencyBRL(regularPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  {p.cachiblack_ends_at && (
                    <p className="flex items-center gap-1 text-[11px] font-bold text-[#5B1A7E]">
                      <Clock className="h-3.5 w-3.5 text-[#FF7A00]" />
                      Até{" "}
                      {new Date(p.cachiblack_ends_at).toLocaleDateString(
                        "pt-BR"
                      )}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

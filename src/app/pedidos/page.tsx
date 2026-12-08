import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, Star, Store } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ORDER_STATUS_META } from "@/lib/order-labels";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { formatCurrencyBRL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meus Pedidos — AXPET",
};

export default async function MeusPedidosPage() {
  const user = await getCurrentUserContext();
  if (!user) {
    redirect("/entrar?next=/pedidos");
  }

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, delivery_method, subtotal, delivery_fee, total_amount, status, payment_status, created_at, providers(business_name, slug), order_items(id, product_name, quantity, unit_price)"
    )
    .eq("tutor_id", user.userId)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Meus Pedidos
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Acompanhe o andamento das suas compras na Loja AXPET.
        </p>
      </div>

      {!orders || orders.length === 0 ? (
        <div className="card-axpet p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-2xl font-extrabold text-[#5B1A7E]">
            Nenhum pedido ainda
          </h2>
          <Link
            href="/loja"
            className="bg-brand-orange-gradient mt-5 inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
          >
            Ir para a Loja Pet
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const prov = ord.providers as unknown as {
              business_name: string;
              slug: string;
            } | null;
            const items =
              (ord.order_items as unknown as {
                id: string;
                product_name: string;
                quantity: number;
                unit_price: number;
              }[]) ?? [];
            const meta =
              ORDER_STATUS_META[ord.status] ?? ORDER_STATUS_META.new;

            return (
              <div key={ord.id} className="card-axpet space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs font-semibold text-[#6E6A78]">
                      {formatDateTimeBR(ord.created_at)}
                    </span>
                  </div>
                  <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                    {formatCurrencyBRL(Number(ord.total_amount))}
                  </span>
                </div>

                {prov && (
                  <Link
                    href={`/profissional/${prov.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
                  >
                    <Store className="h-4 w-4 text-[#FF7A00]" />
                    {prov.business_name}
                  </Link>
                )}

                <ul className="space-y-1 rounded-2xl bg-[#FBF8FD] p-3 text-xs">
                  {items.map((it) => (
                    <li key={it.id} className="flex justify-between">
                      <span>
                        {it.quantity}x {it.product_name}
                      </span>
                      <span className="font-bold">
                        {formatCurrencyBRL(Number(it.unit_price) * it.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#6E6A78]">
                    Entrega:{" "}
                    <strong>
                      {ord.delivery_method === "pickup"
                        ? "Retirada na loja"
                        : "Entrega local"}
                    </strong>{" "}
                    • Pagamento:{" "}
                    <strong className="uppercase">{ord.payment_status}</strong>
                  </p>
                  {ord.status === "delivered" && (
                    <Link
                      href={`/avaliar/pedido/${ord.id}`}
                      className="bg-brand-orange-gradient inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-bold text-white"
                    >
                      <Star className="h-3.5 w-3.5 fill-white" />
                      Avaliar compra
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

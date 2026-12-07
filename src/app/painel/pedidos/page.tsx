import { redirect } from "next/navigation";
import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import {
  ProviderOrdersManager,
  type ProviderOrderRow,
} from "@/components/panel/ProviderOrdersManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pedidos da Loja — Painel AXPET",
};

export default async function PainelPedidosPage() {
  const { provider } = await requireProviderContext();
  if (provider.type !== "company") {
    redirect("/painel");
  }

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select(
      "id, tutor_id, delivery_method, total_amount, provider_amount, status, payment_status, created_at, profiles!orders_tutor_id_fkey(full_name), order_items(product_name, quantity, unit_price)"
    )
    .eq("provider_id", provider.id)
    .order("created_at", { ascending: false });

  const rows: ProviderOrderRow[] = (orders ?? []).map((o) => {
    const prof = o.profiles as unknown as { full_name: string } | null;
    const items =
      (o.order_items as unknown as {
        product_name: string;
        quantity: number;
        unit_price: number;
      }[]) ?? [];
    return {
      id: o.id,
      tutor_id: o.tutor_id,
      tutor_name: prof?.full_name || "Cliente",
      delivery_method: o.delivery_method,
      total_amount: Number(o.total_amount || 0),
      provider_amount: Number(o.provider_amount || 0),
      status: o.status,
      payment_status: o.payment_status,
      created_at: o.created_at,
      items: items.map((i) => ({
        product_name: i.product_name,
        quantity: i.quantity,
        unit_price: Number(i.unit_price),
      })),
    };
  });

  return <ProviderOrdersManager initialOrders={rows} />;
}

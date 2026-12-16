import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  MySubscriptionsClient,
  type MySubscriptionItem,
} from "@/components/shop/MySubscriptionsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Minhas Assinaturas — AXPET",
};

export default async function MinhasAssinaturasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar?next=/assinaturas");
  }

  const { data } = await supabase
    .from("product_subscriptions")
    .select(
      "id, product_id, quantity, interval_days, discount_percent, final_price, status, next_billing_date, payment_method, products(name, image_urls), providers(business_name, slug)"
    )
    .eq("tutor_id", user.id)
    .order("created_at", { ascending: false });

  const items: MySubscriptionItem[] = (data ?? []).map((row) => {
    const prod = row.products as unknown as {
      name?: string;
      image_urls?: string[];
    } | null;
    const prov = row.providers as unknown as {
      business_name?: string;
      slug?: string;
    } | null;

    return {
      id: row.id as string,
      product_id: row.product_id as string,
      product_name: prod?.name ?? "Produto Pet",
      product_image: prod?.image_urls?.[0] ?? null,
      provider_name: prov?.business_name ?? "Loja AXPET",
      provider_slug: prov?.slug ?? "",
      quantity: Number(row.quantity || 1),
      interval_days: Number(row.interval_days || 30) as 15 | 30 | 45 | 60,
      discount_percent: Number(row.discount_percent || 0),
      final_price: Number(row.final_price || 0),
      status: row.status as "active" | "paused" | "cancelled",
      next_billing_date: row.next_billing_date as string,
      payment_method: row.payment_method as string,
    };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Minhas Assinaturas
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Pause, altere a próxima data, mude a periodicidade ou cancele suas
          compras recorrentes quando quiser.
        </p>
      </div>

      <MySubscriptionsClient initialSubscriptions={items} />
    </div>
  );
}

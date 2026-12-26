import { redirect } from "next/navigation";
import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import {
  ProductsManager,
  type ProductCategoryOpt,
  type ProductRow,
} from "@/components/panel/ProductsManager";
import type { PlatformFeeTable } from "@/components/panel/FeeSimulatorBox";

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
  const [catsRes, prodsRes, settingsRes] = await Promise.all([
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
    supabase.from("platform_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const settings = settingsRes.data;
  const feeTable: PlatformFeeTable = {
    ecosystemPercent: Number(settings?.ecosystem_fee_percent ?? 10),
    pixPercent: Number(settings?.fee_pix_percent ?? 0.99),
    boletoPercent: Number(settings?.fee_boleto_percent ?? 3.99),
    creditCardPercent: Number(settings?.fee_credit_card_percent ?? 4.99),
    pixDays: Number(
      settings?.payout_release_days_pix ?? settings?.payout_release_days ?? 2
    ),
    boletoDays: Number(settings?.payout_release_days_boleto ?? 4),
    creditCardDays: Number(settings?.payout_release_days_credit_card ?? 35),
  };

  return (
    <ProductsManager
      userId={user.userId}
      providerId={provider.id}
      categories={(catsRes.data as ProductCategoryOpt[] | null) ?? []}
      initialProducts={(prodsRes.data as ProductRow[] | null) ?? []}
      feeTable={feeTable}
    />
  );
}

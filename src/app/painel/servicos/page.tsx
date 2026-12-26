import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import {
  ServicesManager,
  type CategoryOption,
  type ServiceItem,
} from "@/components/panel/ServicesManager";
import type { PlatformFeeTable } from "@/components/panel/FeeSimulatorBox";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meus Serviços — Painel AXPET",
};

export default async function PainelServicosPage() {
  const { provider } = await requireProviderContext();
  const supabase = await createClient();

  const [{ data: categories }, { data: services }, { data: settings }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("id, name")
        .eq("kind", "service")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("services")
        .select("*")
        .eq("provider_id", provider.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("platform_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle(),
    ]);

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
    <ServicesManager
      providerId={provider.id}
      categories={(categories as CategoryOption[] | null) ?? []}
      initialServices={(services as ServiceItem[] | null) ?? []}
      feeTable={feeTable}
    />
  );
}

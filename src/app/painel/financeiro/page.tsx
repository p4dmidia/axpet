import { requireProviderContext } from "@/lib/provider-auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  FinancialDashboard,
  type ProviderPaymentRow,
} from "@/components/panel/FinancialDashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Financeiro — Painel AXPET",
};

export default async function PainelFinanceiroPage() {
  const { user, provider } = await requireProviderContext();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const [paymentsRes, settingsRes, provWalletRes] = await Promise.all([
    supabase
      .from("payments")
      .select(
        "id, reference_type, method, amount_total, platform_fee, provider_net, status, release_at, released_at, created_at"
      )
      .eq("provider_id", provider.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("platform_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle(),
    adminClient
      .from("providers")
      .select("asaas_wallet_id")
      .eq("id", provider.id)
      .single(),
  ]);

  const rows: ProviderPaymentRow[] = (paymentsRes.data ?? []).map((p) => ({
    ...p,
    amount_total: Number(p.amount_total || 0),
    platform_fee: Number(p.platform_fee || 0),
    provider_net: Number(p.provider_net || 0),
  }));

  return (
    <FinancialDashboard
      providerId={provider.id}
      userId={user.userId}
      initialWalletId={provWalletRes.data?.asaas_wallet_id ?? ""}
      payoutDays={{
        pix: Number(
          settingsRes.data?.payout_release_days_pix ??
            settingsRes.data?.payout_release_days ??
            2
        ),
        boleto: Number(settingsRes.data?.payout_release_days_boleto ?? 4),
        creditCard: Number(
          settingsRes.data?.payout_release_days_credit_card ?? 35
        ),
      }}
      payments={rows}
    />
  );
}

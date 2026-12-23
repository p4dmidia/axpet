import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_COMMUNITY_RULES } from "@/lib/community-labels";
import {
  SettingsForm,
  type PlatformSettingsData,
} from "@/components/admin/SettingsForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Configurações — Admin AXPET",
};

export default async function AdminConfiguracoesPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const initial: PlatformSettingsData = {
    platform_name: data?.platform_name ?? "AXPET — Rede Social Pet",
    support_email: data?.support_email ?? "contato@axpet.com.br",
    support_phone: data?.support_phone ?? "",
    instagram_url: data?.instagram_url ?? "",
    facebook_url: data?.facebook_url ?? "",
    telepet_url: data?.telepet_url ?? "",
    revista_url: data?.revista_url ?? "",
    default_search_radius_km: Number(data?.default_search_radius_km ?? 15),
    free_cancellation_hours: Number(data?.free_cancellation_hours ?? 24),
    late_cancellation_refund_percent: Number(
      data?.late_cancellation_refund_percent ?? 50
    ),
    provider_confirm_timeout_hours: Number(
      data?.provider_confirm_timeout_hours ?? 12
    ),
    payout_release_days: Number(data?.payout_release_days ?? 2),
    payout_release_days_pix: Number(
      data?.payout_release_days_pix ?? data?.payout_release_days ?? 2
    ),
    payout_release_days_boleto: Number(data?.payout_release_days_boleto ?? 4),
    payout_release_days_credit_card: Number(
      data?.payout_release_days_credit_card ?? 35
    ),
    fee_pix_percent: Number(data?.fee_pix_percent ?? 0.99),
    fee_credit_card_percent: Number(data?.fee_credit_card_percent ?? 4.99),
    fee_boleto_percent: Number(data?.fee_boleto_percent ?? 3.99),
    ecosystem_fee_percent: Number(data?.ecosystem_fee_percent ?? 10),
    partner_licenciado_direct_percent: Number(
      data?.partner_licenciado_direct_percent ?? 3
    ),
    partner_seller_percent: Number(data?.partner_seller_percent ?? 2),
    partner_network_l1_percent: Number(data?.partner_network_l1_percent ?? 1),
    partner_network_l2_percent: Number(data?.partner_network_l2_percent ?? 0),
    partner_network_l3_percent: Number(data?.partner_network_l3_percent ?? 0),
    partner_commission_release_days: Number(
      data?.partner_commission_release_days ?? 7
    ),
    partner_cookie_days: Number(data?.partner_cookie_days ?? 30),
    partner_inactive_forfeits_commission: Boolean(
      data?.partner_inactive_forfeits_commission ?? true
    ),
    event_fee_percent: Number(data?.event_fee_percent ?? 10),
    event_fee_mode: (data?.event_fee_mode === "deduct" ? "deduct" : "add") as
      | "add"
      | "deduct",
    event_payout_release_days: Number(data?.event_payout_release_days ?? 3),
    club_enabled: Boolean(data?.club_enabled ?? true),
    club_monthly_price: Number(data?.club_monthly_price ?? 19.9),
    club_default_discount_percent: Number(
      data?.club_default_discount_percent ?? 5
    ),
    loyalty_point_value_brl: Number(data?.loyalty_point_value_brl ?? 0.05),
    loyalty_max_redeem_percent: Number(data?.loyalty_max_redeem_percent ?? 50),
    cachiblack_title:
      data?.cachiblack_title &&
      !String(data.cachiblack_title).toLowerCase().includes("cachiblack")
        ? data.cachiblack_title
        : "Black Pet — Ofertas Relâmpago",
    cachiblack_active: Boolean(data?.cachiblack_active ?? true),
    manual_provider_approval: Boolean(data?.manual_provider_approval ?? true),
    allowed_pet_cnaes:
      data?.allowed_pet_cnaes ??
      "7500100,9609208,9609207,4789004,4618499,4649499,4771704,1066000,8599699",
    story_duration_hours: Number(data?.story_duration_hours ?? 24),
    community_require_approval: Boolean(
      data?.community_require_approval ?? true
    ),
    community_rules: data?.community_rules || DEFAULT_COMMUNITY_RULES,
    caramelo_welcome_message: data?.caramelo_welcome_message ?? "",
    caramelo_system_prompt: data?.caramelo_system_prompt ?? "",
    terms_of_use: data?.terms_of_use ?? "",
    privacy_policy: data?.privacy_policy ?? "",
  };

  return <SettingsForm initial={initial} />;
}

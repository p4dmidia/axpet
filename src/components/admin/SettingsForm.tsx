"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { validatePartnerCommissionLimits } from "@/lib/partner-commissions";

export interface PlatformSettingsData {
  platform_name: string;
  support_email: string;
  support_phone: string;
  instagram_url: string;
  facebook_url: string;
  telepet_url: string;
  revista_url: string;
  default_search_radius_km: number;
  free_cancellation_hours: number;
  late_cancellation_refund_percent: number;
  provider_confirm_timeout_hours: number;
  payout_release_days: number;
  payout_release_days_pix: number;
  payout_release_days_boleto: number;
  payout_release_days_credit_card: number;
  fee_pix_percent: number;
  fee_credit_card_percent: number;
  fee_boleto_percent: number;
  ecosystem_fee_percent: number;
  partner_licenciado_direct_percent: number;
  partner_seller_percent: number;
  partner_network_l1_percent: number;
  partner_network_l2_percent: number;
  partner_network_l3_percent: number;
  partner_commission_release_days: number;
  partner_cookie_days: number;
  partner_inactive_forfeits_commission: boolean;
  event_fee_percent: number;
  event_fee_mode: "add" | "deduct";
  event_payout_release_days: number;
  club_enabled: boolean;
  club_monthly_price: number;
  club_default_discount_percent: number;
  loyalty_point_value_brl: number;
  loyalty_max_redeem_percent: number;
  cachiblack_title: string;
  cachiblack_active: boolean;
  manual_provider_approval: boolean;
  allowed_pet_cnaes: string;
  story_duration_hours: number;
  community_require_approval: boolean;
  community_rules: string;
  caramelo_welcome_message: string;
  caramelo_system_prompt: string;
  terms_of_use: string;
  privacy_policy: string;
}

export function SettingsForm({
  initial,
}: {
  initial: PlatformSettingsData;
}) {
  const router = useRouter();
  const [form, setForm] = useState<PlatformSettingsData>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorFields, setErrorFields] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  function setField<K extends keyof PlatformSettingsData>(
    key: K,
    value: PlatformSettingsData[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errorFields.includes(String(key))) {
      setErrorFields((prev) => prev.filter((f) => f !== String(key)));
    }
  }

  function inputClass(fieldName: string) {
    const hasErr = errorFields.includes(fieldName);
    return `h-11 w-full rounded-2xl border px-4 text-sm focus:outline-none ${
      hasErr
        ? "border-[#E5484D] bg-[#E5484D]/5 ring-2 ring-[#E5484D]/25"
        : "border-[#5B1A7E]/20 bg-[#FBF8FD] focus:border-[#FF7A00] focus:bg-white"
    }`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorFields([]);
    setSuccess(null);

    if (!form.platform_name.trim()) {
      setError("O nome da plataforma é obrigatório.");
      setErrorFields(["platform_name"]);
      return;
    }

    const mmnCheck = validatePartnerCommissionLimits({
      ecosystem_fee_percent: form.ecosystem_fee_percent,
      partner_licenciado_direct_percent: form.partner_licenciado_direct_percent,
      partner_seller_percent: form.partner_seller_percent,
      partner_network_l1_percent: form.partner_network_l1_percent,
      partner_network_l2_percent: form.partner_network_l2_percent,
      partner_network_l3_percent: form.partner_network_l3_percent,
    });
    if (!mmnCheck.valid) {
      setError(mmnCheck.error || "Soma de comissões MMN excede a taxa do ecossistema.");
      setErrorFields([
        "partner_licenciado_direct_percent",
        "partner_seller_percent",
        "partner_network_l1_percent",
        "partner_network_l2_percent",
        "partner_network_l3_percent",
      ]);
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("platform_settings")
        .update({
          ...form,
          default_search_radius_km: Math.max(
            0,
            Number(form.default_search_radius_km) || 0
          ),
          free_cancellation_hours: Math.max(
            0,
            Number(form.free_cancellation_hours) || 0
          ),
          late_cancellation_refund_percent: Math.min(
            100,
            Math.max(0, Number(form.late_cancellation_refund_percent) || 0)
          ),
          provider_confirm_timeout_hours: Math.max(
            0,
            Number(form.provider_confirm_timeout_hours) || 0
          ),
          payout_release_days: Math.max(
            0,
            Number(form.payout_release_days_pix) || 0
          ),
          payout_release_days_pix: Math.max(
            0,
            Number(form.payout_release_days_pix) || 0
          ),
          payout_release_days_boleto: Math.max(
            0,
            Number(form.payout_release_days_boleto) || 0
          ),
          payout_release_days_credit_card: Math.max(
            0,
            Number(form.payout_release_days_credit_card) || 0
          ),
          fee_pix_percent: Math.max(0, Number(form.fee_pix_percent) || 0),
          fee_credit_card_percent: Math.max(
            0,
            Number(form.fee_credit_card_percent) || 0
          ),
          fee_boleto_percent: Math.max(0, Number(form.fee_boleto_percent) || 0),
          ecosystem_fee_percent: Math.max(
            0,
            Number(form.ecosystem_fee_percent) || 0
          ),
          partner_licenciado_direct_percent: Math.max(
            0,
            Number(form.partner_licenciado_direct_percent) || 0
          ),
          partner_seller_percent: Math.max(
            0,
            Number(form.partner_seller_percent) || 0
          ),
          partner_network_l1_percent: Math.max(
            0,
            Number(form.partner_network_l1_percent) || 0
          ),
          partner_network_l2_percent: Math.max(
            0,
            Number(form.partner_network_l2_percent) || 0
          ),
          partner_network_l3_percent: Math.max(
            0,
            Number(form.partner_network_l3_percent) || 0
          ),
          partner_commission_release_days: Math.max(
            0,
            Number(form.partner_commission_release_days) || 0
          ),
          partner_cookie_days: Math.max(
            1,
            Number(form.partner_cookie_days) || 30
          ),
          event_fee_percent: Math.max(0, Number(form.event_fee_percent) || 0),
          event_fee_mode: form.event_fee_mode === "deduct" ? "deduct" : "add",
          event_payout_release_days: Math.max(
            0,
            Number(form.event_payout_release_days) || 0
          ),
          club_monthly_price: Math.max(0, Number(form.club_monthly_price) || 0),
          club_default_discount_percent: Math.min(
            50,
            Math.max(0, Number(form.club_default_discount_percent) || 0)
          ),
          loyalty_point_value_brl: Math.max(
            0.001,
            Number(form.loyalty_point_value_brl) || 0.05
          ),
          loyalty_max_redeem_percent: Math.min(
            100,
            Math.max(0, Number(form.loyalty_max_redeem_percent) || 0)
          ),
          story_duration_hours: Math.max(
            0,
            Number(form.story_duration_hours) || 0
          ),
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);

      if (updErr) {
        setError("Erro ao salvar configurações: " + updErr.message);
        return;
      }

      setSuccess(
        "Configurações salvas no banco! Todo o sistema já está obedecendo às novas regras."
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#EFE6F7]/70 p-4 text-xs font-bold text-[#5B1A7E]">
        Regra global: toda regra numérica abaixo aceita <strong>0</strong> para
        indicar que a regra não se aplica. Comissões por categoria de serviço e
        produto ficam na aba <strong>Categorias</strong>.
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Agendamento e Financeiro */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Agendamentos, Cancelamento e Repasse
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Prazo de cancelamento gratuito (horas) — 0 = sempre gratuito
            </label>
            <input
              type="number"
              min={0}
              value={form.free_cancellation_hours}
              onChange={(e) =>
                setField("free_cancellation_hours", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Reembolso fora do prazo (%) — 0 a 100
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.late_cancellation_refund_percent}
              onChange={(e) =>
                setField(
                  "late_cancellation_refund_percent",
                  Number(e.target.value)
                )
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Tempo para profissional confirmar (horas) — 0 = sem limite
            </label>
            <input
              type="number"
              min={0}
              value={form.provider_confirm_timeout_hours}
              onChange={(e) =>
                setField(
                  "provider_confirm_timeout_hours",
                  Number(e.target.value)
                )
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Repasse Pix (dias) — Asaas paga na hora (rec.: 2 a 3)
            </label>
            <input
              type="number"
              min={0}
              value={form.payout_release_days_pix}
              onChange={(e) => {
                const v = Number(e.target.value);
                setField("payout_release_days_pix", v);
                setField("payout_release_days", v);
              }}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Repasse Boleto (dias) — Asaas compensa em até 2d úteis (rec.: 4)
            </label>
            <input
              type="number"
              min={0}
              value={form.payout_release_days_boleto}
              onChange={(e) =>
                setField("payout_release_days_boleto", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Repasse Cartão de Crédito (dias) — Asaas paga em D+32 (rec.: 35)
            </label>
            <input
              type="number"
              min={0}
              value={form.payout_release_days_credit_card}
              onChange={(e) =>
                setField(
                  "payout_release_days_credit_card",
                  Number(e.target.value)
                )
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Taxas do Ecossistema (Pix, Cartão, Boleto + Taxa AXPet) */}
      <section className="card-axpet space-y-4 p-6">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Taxas do Ecossistema (Vendas, Serviços e Assinaturas)
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Em toda venda são descontados do prestador/loja a{" "}
            <strong>taxa do meio de pagamento</strong> + a{" "}
            <strong>taxa do ecossistema AXPet</strong>.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Taxa Pix (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.fee_pix_percent}
              onChange={(e) =>
                setField("fee_pix_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Taxa Cartão de Crédito (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.fee_credit_card_percent}
              onChange={(e) =>
                setField("fee_credit_card_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Taxa Boleto (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.fee_boleto_percent}
              onChange={(e) =>
                setField("fee_boleto_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Taxa Ecossistema AXPet (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.ecosystem_fee_percent}
              onChange={(e) =>
                setField("ecosystem_fee_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-2 rounded-2xl bg-[#FBF8FD] p-3.5 text-xs font-bold text-[#5B1A7E] sm:grid-cols-3">
          <span>
            Pix total:{" "}
            {(
              Number(form.fee_pix_percent || 0) +
              Number(form.ecosystem_fee_percent || 0)
            )
              .toFixed(2)
              .replace(".", ",")}
            %
          </span>
          <span>
            Cartão total:{" "}
            {(
              Number(form.fee_credit_card_percent || 0) +
              Number(form.ecosystem_fee_percent || 0)
            )
              .toFixed(2)
              .replace(".", ",")}
            %
          </span>
          <span>
            Boleto total:{" "}
            {(
              Number(form.fee_boleto_percent || 0) +
              Number(form.ecosystem_fee_percent || 0)
            )
              .toFixed(2)
              .replace(".", ",")}
            %
          </span>
        </div>
      </section>

      {/* Programa de Parceiros (Exército AXPet — MMN até 3 níveis) */}
      <section className="card-axpet space-y-4 p-6">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Programa de Parceiros (Exército AXPet — MMN até 3 níveis)
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            As comissões saem de dentro da{" "}
            <strong>Taxa do Ecossistema ({form.ecosystem_fee_percent}%)</strong>.
            O sistema bloqueia automaticamente caso a soma máxima ultrapasse
            esse limite.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Licenciado direto (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.partner_licenciado_direct_percent}
              onChange={(e) =>
                setField("partner_licenciado_direct_percent", Number(e.target.value))
              }
              className={inputClass("partner_licenciado_direct_percent")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Embaixador / Afiliado (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.partner_seller_percent}
              onChange={(e) =>
                setField("partner_seller_percent", Number(e.target.value))
              }
              className={inputClass("partner_seller_percent")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Rede Nível 1 (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.partner_network_l1_percent}
              onChange={(e) =>
                setField("partner_network_l1_percent", Number(e.target.value))
              }
              className={inputClass("partner_network_l1_percent")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Rede Nível 2 (%) — 0 = desligado
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.partner_network_l2_percent}
              onChange={(e) =>
                setField("partner_network_l2_percent", Number(e.target.value))
              }
              className={inputClass("partner_network_l2_percent")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Rede Nível 3 (%) — 0 = desligado
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.partner_network_l3_percent}
              onChange={(e) =>
                setField("partner_network_l3_percent", Number(e.target.value))
              }
              className={inputClass("partner_network_l3_percent")}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Prazo liberação comissão (dias) — 0 = imediato
            </label>
            <input
              type="number"
              min={0}
              value={form.partner_commission_release_days}
              onChange={(e) =>
                setField("partner_commission_release_days", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Validade do link de indicação (dias)
            </label>
            <input
              type="number"
              min={1}
              value={form.partner_cookie_days}
              onChange={(e) =>
                setField("partner_cookie_days", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-xs font-bold text-[#3D0F57]">
            <input
              type="checkbox"
              checked={form.partner_inactive_forfeits_commission}
              onChange={(e) =>
                setField("partner_inactive_forfeits_commission", e.target.checked)
              }
              className="h-4 w-4 accent-[#FF7A00]"
            />
            Parceiro inativo perde comissão para a AXPet
          </label>
        </div>
      </section>

      {/* Eventos e Ingressos (Comunidade Pet) */}
      <section className="card-axpet space-y-4 p-6">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Eventos e Ingressos (Comunidade Pet)
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Defina a taxa sobre ingressos pagos e se ela é somada ao comprador
            ou descontada do repasse do promotor (0 = sem taxa).
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Taxa sobre ingressos (%)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              value={form.event_fee_percent}
              onChange={(e) =>
                setField("event_fee_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Modo de cobrança da taxa
            </label>
            <select
              value={form.event_fee_mode}
              onChange={(e) =>
                setField("event_fee_mode", e.target.value as "add" | "deduct")
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            >
              <option value="add">Somar ao comprador (ex.: R$ 50 → R$ 55)</option>
              <option value="deduct">
                Descontar do promotor (ex.: R$ 50 → promotor R$ 45)
              </option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Prazo liberação repasse promotor (dias)
            </label>
            <input
              type="number"
              min={0}
              value={form.event_payout_release_days}
              onChange={(e) =>
                setField("event_payout_release_days", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Clube de Descontos, Fidelidade e Ofertas Relâmpago (Black Pet) */}
      <section className="card-axpet space-y-4 p-6">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Clube de Descontos, Pontos, Cashback e Ofertas Relâmpago (Black Pet)
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Configure o preço mensal do Clube AXPet, valor de cada ponto, limite
            de resgate por compra (0 = sem limite) e a vitrine Black Pet.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Mensalidade Clube AXPet (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={form.club_monthly_price}
              onChange={(e) =>
                setField("club_monthly_price", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Desconto padrão Clube (%)
            </label>
            <input
              type="number"
              step="any"
              min={0}
              max={50}
              value={form.club_default_discount_percent}
              onChange={(e) =>
                setField("club_default_discount_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Valor de 1 ponto em R$ (ex.: 0.05)
            </label>
            <input
              type="number"
              step="any"
              min={0}
              value={form.loyalty_point_value_brl}
              onChange={(e) =>
                setField("loyalty_point_value_brl", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Limite de resgate por compra (%) — 0 = livre
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.loyalty_max_redeem_percent}
              onChange={(e) =>
                setField("loyalty_max_redeem_percent", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Título da vitrine Ofertas Relâmpago / Black Pet
            </label>
            <input
              type="text"
              value={form.cachiblack_title}
              onChange={(e) => setField("cachiblack_title", e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div className="flex flex-col justify-end gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={form.club_enabled}
                onChange={(e) => setField("club_enabled", e.target.checked)}
                className="h-4 w-4 accent-[#FF7A00]"
              />
              Clube AXPet ativo
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={form.cachiblack_active}
                onChange={(e) => setField("cachiblack_active", e.target.checked)}
                className="h-4 w-4 accent-[#FF7A00]"
              />
              Vitrine Ofertas Relâmpago (Black Pet) ativa
            </label>
          </div>
        </div>
      </section>

      {/* Busca, Cadastro e Stories */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Busca, Cadastros e Rede Social
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Raio padrão &ldquo;Perto de mim&rdquo; (km) — 0 = sem limite
            </label>
            <input
              type="number"
              min={0}
              value={form.default_search_radius_km}
              onChange={(e) =>
                setField("default_search_radius_km", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Duração dos Stories (horas) — padrão 24
            </label>
            <input
              type="number"
              min={0}
              value={form.story_duration_hours}
              onChange={(e) =>
                setField("story_duration_hours", Number(e.target.value))
              }
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-3 self-end rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
            <input
              type="checkbox"
              checked={form.manual_provider_approval}
              onChange={(e) =>
                setField("manual_provider_approval", e.target.checked)
              }
              className="h-4 w-4 accent-[#FF7A00]"
            />
            Exigir aprovação manual de novos profissionais
          </label>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            CNAEs Pet permitidos no cadastro CNPJ (códigos de 7 dígitos
            separados por vírgula — 0 = liberar qualquer CNAE ativo)
          </label>
          <input
            type="text"
            value={form.allowed_pet_cnaes}
            onChange={(e) => setField("allowed_pet_cnaes", e.target.value)}
            placeholder="7500100,9609208,9609207,4789004,4771704"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
          <p className="mt-1 text-[11px] text-[#6E6A78]">
            Exemplos: 7500100 (Veterinária), 9609208 (Banho e Tosa), 9609207
            (Hotel/Creche Pet), 4789004 (Petshop/Ração), 4771704 (Farmácia
            Veterinária).
          </p>
        </div>

        <div className="space-y-3 border-t border-[#5B1A7E]/10 pt-4">
          <h3 className="font-display text-base font-extrabold text-[#5B1A7E]">
            Comunidade Pet (/comunidade)
          </h3>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
            <input
              type="checkbox"
              checked={form.community_require_approval}
              onChange={(e) =>
                setField("community_require_approval", e.target.checked)
              }
              className="h-4 w-4 accent-[#FF7A00]"
            />
            Exigir aprovação manual do Admin para novos membros entrarem na
            Comunidade Pet
          </label>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Regras de Boa Conduta da Comunidade Pet (exibidas ao pedir
              participação)
            </label>
            <textarea
              rows={5}
              value={form.community_rules}
              onChange={(e) => setField("community_rules", e.target.value)}
              className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Caramelo IA */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Caramelo IA (Assistente Virtual)
        </h2>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            Mensagem de boas-vindas (aparece na Home e ao abrir o chat)
          </label>
          <input
            type="text"
            value={form.caramelo_welcome_message}
            onChange={(e) =>
              setField("caramelo_welcome_message", e.target.value)
            }
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            Instruções do Caramelo IA (tom de voz, regras e aviso veterinário)
          </label>
          <textarea
            rows={4}
            value={form.caramelo_system_prompt}
            onChange={(e) => setField("caramelo_system_prompt", e.target.value)}
            className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm"
          />
        </div>
      </section>

      {/* Dados institucionais e textos legais */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Dados da Plataforma e Textos Legais
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Nome da plataforma
            </label>
            <input
              type="text"
              value={form.platform_name}
              onChange={(e) => setField("platform_name", e.target.value)}
              className={inputClass("platform_name")}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              E-mail de suporte
            </label>
            <input
              type="email"
              value={form.support_email}
              onChange={(e) => setField("support_email", e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Telefone / WhatsApp de suporte
            </label>
            <input
              type="text"
              value={form.support_phone}
              onChange={(e) => setField("support_phone", e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Instagram URL
            </label>
            <input
              type="url"
              value={form.instagram_url}
              onChange={(e) => setField("instagram_url", e.target.value)}
              placeholder="https://instagram.com/axpet"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Facebook URL
            </label>
            <input
              type="url"
              value={form.facebook_url}
              onChange={(e) => setField("facebook_url", e.target.value)}
              placeholder="https://facebook.com/axpet"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Link da TelePet (Telemedicina Veterinária — site externo)
            </label>
            <input
              type="url"
              value={form.telepet_url}
              onChange={(e) => setField("telepet_url", e.target.value)}
              placeholder="https://telepet.com.br"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Link da Revista Online Interativa (site externo)
            </label>
            <input
              type="url"
              value={form.revista_url}
              onChange={(e) => setField("revista_url", e.target.value)}
              placeholder="https://revista.axpet.com.br"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            Termos de Uso (exibido em /termos)
          </label>
          <textarea
            rows={4}
            value={form.terms_of_use}
            onChange={(e) => setField("terms_of_use", e.target.value)}
            className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            Política de Privacidade (exibido em /privacidade)
          </label>
          <textarea
            rows={4}
            value={form.privacy_policy}
            onChange={(e) => setField("privacy_policy", e.target.value)}
            className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm"
          />
        </div>
      </section>

      <div className="space-y-3">
        <Button type="submit" size="lg" loading={saving}>
          <Save className="h-4 w-4" />
          Salvar todas as configurações
        </Button>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/35 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-2xl border border-[#22A861]/35 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}
      </div>
    </form>
  );
}

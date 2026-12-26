import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";
import {
  calculateEcosystemSplit,
  DEFAULT_ECOSYSTEM_FEES,
  type PaymentMethod,
} from "@/lib/ecosystem-fees";
import {
  calculatePartnerCommissions,
  DEFAULT_PARTNER_COMMISSION_CONFIG,
  insertPartnerCommissions,
  resolvePartnerChainFromCode,
} from "@/lib/partner-commissions";
import { computeReleaseAtIso } from "@/lib/payout-schedule";

const createPaymentSchema = z.object({
  reference_type: z.enum(["appointment", "order_group"]),
  reference_id: z.string().uuid("Referência inválida."),
  method: z.enum(["pix", "credit_card", "boleto"]),
  partner_code: z.string().trim().max(32).optional(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { reference_type, reference_id, method, partner_code } = parsed.data;

    // Busca taxas do ecossistema, regras MMN e prazo de liberação na Config
    const serviceClient = createAdminClient();
    const [{ data: settings }, { data: profile }] = await Promise.all([
      supabase
        .from("platform_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle(),
      serviceClient
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    const feeConfig = {
      fee_pix_percent: Number(
        settings?.fee_pix_percent ?? DEFAULT_ECOSYSTEM_FEES.fee_pix_percent
      ),
      fee_credit_card_percent: Number(
        settings?.fee_credit_card_percent ??
          DEFAULT_ECOSYSTEM_FEES.fee_credit_card_percent
      ),
      fee_boleto_percent: Number(
        settings?.fee_boleto_percent ??
          DEFAULT_ECOSYSTEM_FEES.fee_boleto_percent
      ),
      ecosystem_fee_percent: Number(
        settings?.ecosystem_fee_percent ??
          DEFAULT_ECOSYSTEM_FEES.ecosystem_fee_percent
      ),
    };

    const releaseAt = computeReleaseAtIso(method, settings);

    let amountTotal = 0;
    let providerId: string | null = null;
    let providerWalletId: string | null = null;
    let description = "Pagamento AXPET";

    if (reference_type === "appointment") {
      const { data: appt } = await serviceClient
        .from("appointments")
        .select(
          "id, tutor_id, provider_id, price_total, providers(business_name, asaas_wallet_id), services(name)"
        )
        .eq("id", reference_id)
        .eq("tutor_id", user.id)
        .maybeSingle();

      if (!appt) {
        return NextResponse.json(
          { error: "Agendamento não encontrado." },
          { status: 404 }
        );
      }

      const prov = appt.providers as unknown as {
        business_name: string;
        asaas_wallet_id: string | null;
      } | null;
      const srv = appt.services as unknown as { name: string } | null;

      amountTotal = Number(appt.price_total || 0);
      providerId = appt.provider_id;
      providerWalletId = prov?.asaas_wallet_id ?? null;
      description = `AXPET — ${srv?.name ?? "Serviço"} (${
        prov?.business_name ?? ""
      })`;
    } else {
      const { data: orders } = await supabase
        .from("orders")
        .select("id, provider_id, total_amount")
        .eq("checkout_group_id", reference_id)
        .eq("tutor_id", user.id);

      if (!orders || orders.length === 0) {
        return NextResponse.json(
          { error: "Pedido não encontrado." },
          { status: 404 }
        );
      }

      amountTotal = orders.reduce((acc, o) => acc + Number(o.total_amount), 0);
      providerId = orders.length === 1 ? orders[0].provider_id : null;
      description = `AXPET Loja — Pedido (${orders.length} ${
        orders.length === 1 ? "loja" : "lojas"
      })`;
    }

    // Calcula divisão exata: taxa do meio de pagamento + taxa do ecossistema (10%) + comissões MMN
    const admin = createAdminClient();
    const cookieStore = await cookies();
    const attributionCode =
      partner_code || cookieStore.get("axpet_ref")?.value || "";
    const partnerChain = await resolvePartnerChainFromCode(
      admin,
      attributionCode
    );

    const baseSplit = calculateEcosystemSplit({
      grossAmount: amountTotal,
      method: method as PaymentMethod,
      config: feeConfig,
    });

    const partnerCfg = {
      ecosystem_fee_percent: feeConfig.ecosystem_fee_percent,
      partner_licenciado_direct_percent: Number(
        settings?.partner_licenciado_direct_percent ??
          DEFAULT_PARTNER_COMMISSION_CONFIG.partner_licenciado_direct_percent
      ),
      partner_seller_percent: Number(
        settings?.partner_seller_percent ??
          DEFAULT_PARTNER_COMMISSION_CONFIG.partner_seller_percent
      ),
      partner_network_l1_percent: Number(
        settings?.partner_network_l1_percent ??
          DEFAULT_PARTNER_COMMISSION_CONFIG.partner_network_l1_percent
      ),
      partner_network_l2_percent: Number(
        settings?.partner_network_l2_percent ??
          DEFAULT_PARTNER_COMMISSION_CONFIG.partner_network_l2_percent
      ),
      partner_network_l3_percent: Number(
        settings?.partner_network_l3_percent ??
          DEFAULT_PARTNER_COMMISSION_CONFIG.partner_network_l3_percent
      ),
      partner_commission_release_days: Number(
        settings?.partner_commission_release_days ??
          DEFAULT_PARTNER_COMMISSION_CONFIG.partner_commission_release_days
      ),
      partner_inactive_forfeits_commission: Boolean(
        settings?.partner_inactive_forfeits_commission ?? true
      ),
    };

    const partnerCalc = calculatePartnerCommissions({
      grossAmount: baseSplit.grossAmount,
      ecosystemFeeAmount: baseSplit.ecosystemFeeAmount,
      seller: partnerChain.seller,
      uplineChain: partnerChain.uplineChain,
      payerUserId: user.id,
      config: partnerCfg,
    });

    const split = calculateEcosystemSplit({
      grossAmount: amountTotal,
      method: method as PaymentMethod,
      config: feeConfig,
      partnerCommissionsTotal: partnerCalc.totalPartnerCommissions,
    });

    const billingType =
      method === "pix"
        ? "PIX"
        : method === "credit_card"
        ? "CREDIT_CARD"
        : "BOLETO";

    let gatewayPaymentId: string | null = null;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured() && split.grossAmount > 0) {
      let buyerDoc = (
        (profile?.document_number as string | null | undefined) || ""
      ).replace(/\D/g, "");
      if (buyerDoc.length !== 11 && buyerDoc.length !== 14) {
        const { data: selfProv } = await serviceClient
          .from("providers")
          .select("document_number")
          .eq("user_id", user.id)
          .maybeSingle();
        buyerDoc = (selfProv?.document_number ?? "").replace(/\D/g, "");
      }
      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || "Tutor AXPET",
        email: profile?.email || user.email || "cliente@axpet.com.br",
        cpfCnpj: buyerDoc || undefined,
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType,
        value: split.grossAmount,
        description,
        externalReference: `${reference_type}:${reference_id}`,
        providerWalletId,
        providerNetValue: split.providerNetAmount,
      });
      gatewayPaymentId = charge.gatewayPaymentId;
      pixQrCode = charge.pixQrCode;
      pixCopyPaste = charge.pixCopyPaste;
      invoiceUrl = charge.invoiceUrl;
    } else {
      gatewayPaymentId = `sandbox_${Date.now()}`;
      if (method === "pix") {
        pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-sandbox-${reference_id.slice(
          0,
          8
        )}5204000053039865406${split.grossAmount.toFixed(
          2
        )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
      }
    }

    const { data: payment, error: insErr } = await supabase
      .from("payments")
      .insert({
        payer_id: user.id,
        provider_id: providerId,
        reference_type,
        reference_id,
        gateway: "asaas",
        gateway_payment_id: gatewayPaymentId,
        method,
        amount_total: split.grossAmount,
        platform_fee: split.totalFeeAmount,
        payment_fee_percent: split.paymentFeePercent,
        payment_fee_amount: split.paymentFeeAmount,
        ecosystem_fee_percent: split.ecosystemFeePercent,
        ecosystem_fee_amount: split.ecosystemFeeAmount,
        provider_net: split.providerNetAmount,
        status: split.grossAmount === 0 ? "confirmed" : "pending",
        pix_qr_code: pixQrCode,
        pix_copy_paste: pixCopyPaste,
        invoice_url: invoiceUrl,
        release_at: releaseAt,
      })
      .select("id, status, method, amount_total, pix_copy_paste, invoice_url")
      .single();

    if (insErr || !payment) {
      return NextResponse.json(
        { error: "Erro ao registrar pagamento: " + (insErr?.message ?? "") },
        { status: 500 }
      );
    }

    // Grava no livro-razão sale_splits e comissões MMN (para onde foi cada centavo)
    const { data: insertedSplit } = await admin
      .from("sale_splits")
      .insert({
        payment_id: payment.id,
        reference_type,
        reference_id,
        provider_id: providerId,
        payer_id: user.id,
        payment_method: method,
        gross_amount: split.grossAmount,
        payment_fee_percent: split.paymentFeePercent,
        payment_fee_amount: split.paymentFeeAmount,
        ecosystem_fee_percent: split.ecosystemFeePercent,
        ecosystem_fee_amount: split.ecosystemFeeAmount,
        provider_net_amount: split.providerNetAmount,
        partner_commissions_total: split.partnerCommissionsTotal,
        axpet_net_amount: split.axpetNetAmount,
        status: split.grossAmount === 0 ? "confirmed" : "pending",
        breakdown: {
          description,
          total_fee_percent: split.totalFeePercent,
          total_fee_amount: split.totalFeeAmount,
          attributed_partner_code: partnerCalc.attributedCode,
          partner_entries: partnerCalc.entries,
        },
      })
      .select("id")
      .single();

    if (insertedSplit?.id && partnerCalc.entries.length > 0) {
      await insertPartnerCommissions(admin, {
        saleSplitId: insertedSplit.id as string,
        entries: partnerCalc.entries,
        releaseDays: partnerCfg.partner_commission_release_days,
        immediateConfirmed: split.grossAmount === 0,
      });
    }

    if (reference_type === "appointment") {
      await supabase
        .from("appointments")
        .update({
          commission_percent: split.totalFeePercent,
          commission_amount: split.totalFeeAmount,
          provider_amount: split.providerNetAmount,
          payment_status: split.grossAmount === 0 ? "paid" : "pending",
        })
        .eq("id", reference_id)
        .eq("tutor_id", user.id);
    }

    return NextResponse.json({
      payment,
      split,
      sandbox: !isAsaasConfigured(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro interno ao gerar pagamento.",
      },
      { status: 500 }
    );
  }
}

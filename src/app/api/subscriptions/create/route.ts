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
  roundMoney,
  type PaymentMethod,
} from "@/lib/ecosystem-fees";
import {
  calculatePartnerCommissions,
  DEFAULT_PARTNER_COMMISSION_CONFIG,
  insertPartnerCommissions,
  resolvePartnerChainFromCode,
} from "@/lib/partner-commissions";

const createSubSchema = z.object({
  productId: z.string().uuid("Produto inválido."),
  quantity: z.number().int().min(1).max(20).default(1),
  intervalDays: z.union([
    z.literal(15),
    z.literal(30),
    z.literal(45),
    z.literal(60),
  ]),
  deliveryMethod: z.enum(["pickup", "local_delivery"]),
  deliveryAddress: z
    .object({
      street: z.string().optional(),
      number: z.string().optional(),
      neighborhood: z.string().optional(),
      city: z.string().optional(),
    })
    .optional(),
  paymentMethod: z.enum(["pix", "credit_card", "boleto"]).default("pix"),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Faça login para assinar este produto." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createSubSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const admin = createAdminClient();

    const [{ data: product }, { data: settings }, { data: profile }] =
      await Promise.all([
        admin
          .from("products")
          .select(
            "id, provider_id, name, price, promo_price, stock_qty, is_active, allows_subscription, subscription_discount_percent, providers(id, user_id, business_name, offers_pickup, offers_local_delivery, local_delivery_fee, asaas_wallet_id)"
          )
          .eq("id", data.productId)
          .eq("is_active", true)
          .maybeSingle(),
        admin
          .from("platform_settings")
          .select(
            "payout_release_days, fee_pix_percent, fee_credit_card_percent, fee_boleto_percent, ecosystem_fee_percent, partner_licenciado_direct_percent, partner_seller_percent, partner_network_l1_percent, partner_network_l2_percent, partner_network_l3_percent, partner_commission_release_days, partner_inactive_forfeits_commission"
          )
          .eq("id", 1)
          .maybeSingle(),
        admin
          .from("profiles")
          .select("full_name, email")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

    if (!product || !product.allows_subscription) {
      return NextResponse.json(
        { error: "Este produto não está disponível para assinatura recorrente." },
        { status: 404 }
      );
    }

    if (product.stock_qty < data.quantity) {
      return NextResponse.json(
        { error: `Estoque insuficiente. Disponível: ${product.stock_qty}.` },
        { status: 409 }
      );
    }

    const prov = product.providers as unknown as {
      id: string;
      user_id: string;
      business_name: string;
      offers_pickup: boolean;
      offers_local_delivery: boolean;
      local_delivery_fee: number;
      asaas_wallet_id: string | null;
    };

    const baseUnitPrice =
      product.promo_price !== null &&
      Number(product.promo_price) < Number(product.price)
        ? Number(product.promo_price)
        : Number(product.price);
    const discountPct = Math.min(
      50,
      Math.max(0, Number(product.subscription_discount_percent || 0))
    );
    const discountedUnit = roundMoney(
      baseUnitPrice * (1 - discountPct / 100)
    );
    const subtotal = roundMoney(discountedUnit * data.quantity);
    const deliveryFee =
      data.deliveryMethod === "local_delivery"
        ? Number(prov.local_delivery_fee || 0)
        : 0;
    const totalAmount = roundMoney(subtotal + deliveryFee);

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

    const cookieStore = await cookies();
    const partnerChain = await resolvePartnerChainFromCode(
      admin,
      cookieStore.get("axpet_ref")?.value
    );
    const baseSplit = calculateEcosystemSplit({
      grossAmount: totalAmount,
      method: data.paymentMethod as PaymentMethod,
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
      grossAmount: totalAmount,
      method: data.paymentMethod as PaymentMethod,
      config: feeConfig,
      partnerCommissionsTotal: partnerCalc.totalPartnerCommissions,
    });

    const checkoutGroupId = crypto.randomUUID();
    const nextDate = new Date(
      Date.now() + data.intervalDays * 24 * 60 * 60 * 1000
    )
      .toISOString()
      .slice(0, 10);

    // 1. Cria o 1º pedido da assinatura
    const { data: createdOrder, error: ordErr } = await admin
      .from("orders")
      .insert({
        checkout_group_id: checkoutGroupId,
        tutor_id: user.id,
        provider_id: prov.id,
        delivery_method: data.deliveryMethod,
        delivery_address:
          data.deliveryMethod === "local_delivery"
            ? data.deliveryAddress ?? null
            : null,
        subtotal,
        delivery_fee: deliveryFee,
        total_amount: split.grossAmount,
        commission_amount: split.totalFeeAmount,
        provider_amount: split.providerNetAmount,
        status: "new",
        payment_status: "pending",
      })
      .select("id")
      .single();

    if (ordErr || !createdOrder) {
      return NextResponse.json(
        { error: "Erro ao criar pedido da assinatura: " + (ordErr?.message ?? "") },
        { status: 500 }
      );
    }

    await admin.from("order_items").insert({
      order_id: createdOrder.id,
      product_id: product.id,
      product_name: `${product.name} (Assinatura ${data.intervalDays}d)`,
      quantity: data.quantity,
      unit_price: discountedUnit,
      commission_percent: split.ecosystemFeePercent,
    });

    await admin
      .from("products")
      .update({ stock_qty: Math.max(0, product.stock_qty - data.quantity) })
      .eq("id", product.id);

    // 2. Registra a assinatura recorrente
    const { data: subscription, error: subErr } = await admin
      .from("product_subscriptions")
      .insert({
        tutor_id: user.id,
        provider_id: prov.id,
        product_id: product.id,
        quantity: data.quantity,
        interval_days: data.intervalDays,
        unit_price: baseUnitPrice,
        discount_percent: discountPct,
        final_price: split.grossAmount,
        delivery_method: data.deliveryMethod,
        delivery_address:
          data.deliveryMethod === "local_delivery"
            ? data.deliveryAddress ?? null
            : null,
        payment_method: data.paymentMethod,
        status: "active",
        next_billing_date: nextDate,
        last_order_id: createdOrder.id,
      })
      .select("id")
      .single();

    if (subErr || !subscription) {
      return NextResponse.json(
        { error: "Erro ao salvar assinatura: " + (subErr?.message ?? "") },
        { status: 500 }
      );
    }

    // 3. Gera pagamento Asaas/Sandbox
    const billingType =
      data.paymentMethod === "pix"
        ? "PIX"
        : data.paymentMethod === "boleto"
        ? "BOLETO"
        : "CREDIT_CARD";
    let gatewayPaymentId: string | null = `sandbox_sub_${Date.now()}`;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured() && split.grossAmount > 0) {
      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || "Cliente AXPET",
        email: profile?.email || user.email || "cliente@axpet.com.br",
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType,
        value: split.grossAmount,
        description: `AXPET Assinatura (${data.intervalDays}d) — ${product.name}`,
        externalReference: `order_group:${checkoutGroupId}`,
        providerWalletId: prov.asaas_wallet_id,
        providerNetValue: split.providerNetAmount,
      });
      gatewayPaymentId = charge.gatewayPaymentId;
      pixQrCode = charge.pixQrCode;
      pixCopyPaste = charge.pixCopyPaste;
      invoiceUrl = charge.invoiceUrl;
    } else if (data.paymentMethod === "pix") {
      pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-sub-${checkoutGroupId.slice(
        0,
        8
      )}5204000053039865406${split.grossAmount.toFixed(
        2
      )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
    }

    const releaseDays = Number(settings?.payout_release_days ?? 2);
    const releaseAt = new Date(
      Date.now() + releaseDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: payment, error: payErr } = await admin
      .from("payments")
      .insert({
        payer_id: user.id,
        provider_id: prov.id,
        reference_type: "order_group",
        reference_id: checkoutGroupId,
        gateway: "asaas",
        gateway_payment_id: gatewayPaymentId,
        method: data.paymentMethod,
        amount_total: split.grossAmount,
        platform_fee: split.totalFeeAmount,
        payment_fee_percent: split.paymentFeePercent,
        payment_fee_amount: split.paymentFeeAmount,
        ecosystem_fee_percent: split.ecosystemFeePercent,
        ecosystem_fee_amount: split.ecosystemFeeAmount,
        provider_net: split.providerNetAmount,
        status: "pending",
        pix_qr_code: pixQrCode,
        pix_copy_paste: pixCopyPaste,
        invoice_url: invoiceUrl,
        release_at: releaseAt,
      })
      .select("id")
      .single();

    if (payErr || !payment) {
      return NextResponse.json(
        { error: "Assinatura criada, mas houve erro ao gerar cobrança." },
        { status: 500 }
      );
    }

    const { data: insertedSplit } = await admin
      .from("sale_splits")
      .insert({
        payment_id: payment.id,
        reference_type: "subscription",
        reference_id: subscription.id,
        provider_id: prov.id,
        payer_id: user.id,
        payment_method: data.paymentMethod,
        gross_amount: split.grossAmount,
        payment_fee_percent: split.paymentFeePercent,
        payment_fee_amount: split.paymentFeeAmount,
        ecosystem_fee_percent: split.ecosystemFeePercent,
        ecosystem_fee_amount: split.ecosystemFeeAmount,
        provider_net_amount: split.providerNetAmount,
        partner_commissions_total: split.partnerCommissionsTotal,
        axpet_net_amount: split.axpetNetAmount,
        status: "pending",
        breakdown: {
          subscription_id: subscription.id,
          order_id: createdOrder.id,
          interval_days: data.intervalDays,
          discount_percent: discountPct,
        },
      })
      .select("id")
      .single();

    if (insertedSplit?.id && partnerCalc.entries.length > 0) {
      await insertPartnerCommissions(admin, {
        saleSplitId: insertedSplit.id as string,
        entries: partnerCalc.entries,
        releaseDays: partnerCfg.partner_commission_release_days,
      });
    }

    await admin.from("notifications").insert([
      {
        user_id: prov.user_id,
        title: "Nova assinatura recorrente na loja!",
        body: `Assinatura de ${product.name} (a cada ${data.intervalDays} dias) no valor de R$ ${split.grossAmount.toFixed(2)}.`,
        link_url: "/painel/pedidos",
      },
      {
        user_id: user.id,
        title: "Assinatura criada com sucesso!",
        body: `Você assinou ${product.name} (a cada ${data.intervalDays} dias). Gerencie quando quiser em Minhas Assinaturas.`,
        link_url: "/assinaturas",
      },
    ]);

    return NextResponse.json({
      subscriptionId: subscription.id,
      paymentId: payment.id,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao criar assinatura.",
      },
      { status: 500 }
    );
  }
}

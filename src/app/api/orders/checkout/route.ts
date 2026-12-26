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
import {
  calculateLoyaltyCheckout,
  type LoyaltyMode,
} from "@/lib/loyalty";
import {
  calculateMelhorEnvioQuotes,
  normalizeCep,
} from "@/lib/melhor-envio";
import { computeReleaseAtIso } from "@/lib/payout-schedule";

const checkoutSchema = z.object({
  deliveryByProvider: z.record(
    z.enum(["pickup", "local_delivery", "express_uber_99", "melhor_envio"])
  ),
  melhorEnvioByProvider: z
    .record(
      z.object({
        serviceId: z.number().int().positive(),
      })
    )
    .optional(),
  deliveryAddress: z
    .object({
      zip: z.string().optional(),
      street: z.string().optional(),
      number: z.string().optional(),
      neighborhood: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
    })
    .optional(),
  paymentMethod: z.enum(["pix", "credit_card", "boleto"]),
  buyerCpfCnpj: z.string().trim().max(24).optional(),
  partnerCode: z.string().trim().max(32).optional(),
  useCashback: z.boolean().optional().default(false),
  usePoints: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Faça login para finalizar sua compra." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos no checkout." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const rawCart = cookieStore.get("axpet_cart_v1")?.value;
    let entries: { productId: string; quantity: number }[] = [];
    try {
      entries = rawCart ? JSON.parse(rawCart) : [];
    } catch {
      entries = [];
    }

    if (!Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json(
        { error: "Seu carrinho está vazio." },
        { status: 400 }
      );
    }

    const productIds = entries.map((e) => e.productId);
    const serviceClient = createAdminClient();
    const { data: products } = await serviceClient
      .from("products")
      .select(
        "id, provider_id, name, price, promo_price, is_cachiblack, cachiblack_price, stock_qty, is_active, categories(commission_percent), providers(id, user_id, business_name, address_zip, offers_pickup, offers_local_delivery, local_delivery_fee, free_shipping_min_order, offers_express_delivery, express_delivery_fee, asaas_wallet_id, loyalty_mode, cashback_percent, points_per_brl, club_discount_percent)"
      )
      .in("id", productIds)
      .eq("is_active", true);

    if (!products || products.length === 0) {
      return NextResponse.json(
        { error: "Produtos do carrinho não estão mais disponíveis." },
        { status: 400 }
      );
    }

    // Valida estoque real
    const prodMap = new Map(products.map((p) => [p.id, p]));
    for (const entry of entries) {
      const p = prodMap.get(entry.productId);
      if (!p || p.stock_qty < entry.quantity) {
        return NextResponse.json(
          {
            error: `Estoque insuficiente para "${
              p?.name ?? "produto"
            }". Disponível: ${p?.stock_qty ?? 0}.`,
          },
          { status: 409 }
        );
      }
    }

    // Agrupa por loja (provider_id)
    const groups = new Map<
      string,
      {
        providerId: string;
        providerUserId: string;
        providerName: string;
        addressZip: string | null;
        walletId: string | null;
        loyaltyMode: LoyaltyMode;
        cashbackPercent: number;
        pointsPerBrl: number;
        clubDiscountPercent: number;
        deliveryMethod:
          | "pickup"
          | "local_delivery"
          | "express_uber_99"
          | "melhor_envio";
        localDeliveryFee: number;
        freeShippingMinOrder: number;
        expressDeliveryFee: number;
        deliveryFee: number;
        items: {
          productId: string;
          productName: string;
          quantity: number;
          unitPrice: number;
          commissionPercent: number;
          stockQty: number;
        }[];
      }
    >();

    for (const entry of entries) {
      const p = prodMap.get(entry.productId)!;
      const prov = p.providers as unknown as {
        id: string;
        user_id: string;
        business_name: string;
        address_zip?: string | null;
        offers_pickup: boolean;
        offers_local_delivery: boolean;
        local_delivery_fee: number;
        free_shipping_min_order?: number;
        offers_express_delivery?: boolean;
        express_delivery_fee?: number;
        asaas_wallet_id: string | null;
        loyalty_mode?: LoyaltyMode;
        cashback_percent?: number;
        points_per_brl?: number;
        club_discount_percent?: number;
      };
      const cat = p.categories as unknown as {
        commission_percent?: number;
      } | null;

      const unitPrice =
        p.is_cachiblack &&
        p.cachiblack_price !== null &&
        Number(p.cachiblack_price) < Number(p.price)
          ? Number(p.cachiblack_price)
          : p.promo_price !== null && Number(p.promo_price) < Number(p.price)
          ? Number(p.promo_price)
          : Number(p.price);
      const commissionPercent = Number(cat?.commission_percent ?? 0);

      let group = groups.get(p.provider_id);
      if (!group) {
        const chosenMethod =
          parsed.data.deliveryByProvider[p.provider_id] ??
          (prov.offers_pickup ? "pickup" : "local_delivery");
        group = {
          providerId: p.provider_id,
          providerUserId: prov.user_id,
          providerName: prov.business_name,
          addressZip: prov.address_zip ?? null,
          walletId: prov.asaas_wallet_id,
          loyaltyMode: prov.loyalty_mode ?? "none",
          cashbackPercent: Number(prov.cashback_percent || 0),
          pointsPerBrl: Number(prov.points_per_brl || 0),
          clubDiscountPercent: Number(prov.club_discount_percent || 0),
          deliveryMethod: chosenMethod,
          localDeliveryFee: Number(prov.local_delivery_fee || 0),
          freeShippingMinOrder: Number(prov.free_shipping_min_order || 0),
          expressDeliveryFee: Number(prov.express_delivery_fee || 0),
          deliveryFee:
            chosenMethod === "local_delivery"
              ? Number(prov.local_delivery_fee || 0)
              : chosenMethod === "express_uber_99"
              ? Number(prov.express_delivery_fee || 0)
              : 0,
          items: [],
        };
        groups.set(p.provider_id, group);
      }

      group.items.push({
        productId: p.id,
        productName: p.name,
        quantity: entry.quantity,
        unitPrice,
        commissionPercent,
        stockQty: p.stock_qty,
      });
    }

    const checkoutGroupId = crypto.randomUUID();

    // Busca taxas do ecossistema, regras MMN, fidelidade, clube e carteiras do tutor
    const [{ data: settings }, { data: profile }, { data: clubRow }, { data: walletRows }] =
      await Promise.all([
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
        serviceClient
          .from("club_memberships")
          .select("status")
          .eq("user_id", user.id)
          .maybeSingle(),
        serviceClient
          .from("loyalty_wallets")
          .select("id, provider_id, points_balance, cashback_balance")
          .eq("tutor_id", user.id),
      ]);

    const isClubMember = clubRow?.status === "active";
    const pointValueBrl = Number(settings?.loyalty_point_value_brl ?? 0.05);
    const maxRedeemPercent = Number(settings?.loyalty_max_redeem_percent ?? 50);
    const walletByProvider = new Map(
      (walletRows ?? []).map((w) => [
        w.provider_id as string,
        {
          id: w.id as string,
          points: Number(w.points_balance || 0),
          cashback: Number(w.cashback_balance || 0),
        },
      ])
    );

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

    // Prioridade de atribuição: cupom manual > cookie axpet_ref
    const attributionCode =
      parsed.data.partnerCode || cookieStore.get("axpet_ref")?.value || "";
    const partnerChain = await resolvePartnerChainFromCode(
      serviceClient,
      attributionCode
    );

    let grandTotal = 0;
    let grandPaymentFee = 0;
    let grandEcosystemFee = 0;
    let grandTotalFee = 0;
    let grandProviderNet = 0;
    const singleGroup = groups.size === 1 ? Array.from(groups.values())[0] : null;
    const createdSplitsPayload: Array<{
      orderId: string;
      providerId: string;
      providerName: string;
      split: ReturnType<typeof calculateEcosystemSplit>;
      partnerCalc: ReturnType<typeof calculatePartnerCommissions>;
    }> = [];

    for (const g of groups.values()) {
      const subtotal = g.items.reduce(
        (acc, it) => acc + it.unitPrice * it.quantity,
        0
      );
      let effectiveDeliveryFee =
        g.deliveryMethod === "local_delivery" &&
        g.freeShippingMinOrder > 0 &&
        subtotal >= g.freeShippingMinOrder
          ? 0
          : g.deliveryFee;
      let shippingServiceName: string | null = null;
      let shippingCompany: string | null = null;
      let shippingEstimatedDays: number | null = null;

      if (g.deliveryMethod === "melhor_envio") {
        const toZip = normalizeCep(parsed.data.deliveryAddress?.zip);
        if (toZip.length !== 8) {
          return NextResponse.json(
            {
              error: `Informe um CEP válido para calcular o frete Melhor Envio de ${g.providerName}.`,
            },
            { status: 400 }
          );
        }
        const fromZip = normalizeCep(g.addressZip) || "01310100";
        const quotes = await calculateMelhorEnvioQuotes({
          fromPostalCode: fromZip,
          toPostalCode: toZip,
          items: g.items.map((it) => ({
            id: it.productId,
            quantity: it.quantity,
            insuranceValue: it.unitPrice,
          })),
        });
        const requestedId =
          parsed.data.melhorEnvioByProvider?.[g.providerId]?.serviceId;
        const chosen =
          quotes.find((q) => q.id === requestedId) ?? quotes[0] ?? null;
        if (!chosen) {
          return NextResponse.json(
            {
              error: `Nenhuma transportadora Melhor Envio disponível para o CEP informado na loja ${g.providerName}.`,
            },
            { status: 400 }
          );
        }
        effectiveDeliveryFee = chosen.price;
        shippingServiceName = chosen.name;
        shippingCompany = chosen.company;
        shippingEstimatedDays = chosen.deliveryDays;
      }
      const existingWallet = walletByProvider.get(g.providerId);
      const loyalty = calculateLoyaltyCheckout({
        subtotal,
        deliveryFee: effectiveDeliveryFee,
        isClubMember,
        providerClubDiscountPercent: g.clubDiscountPercent,
        providerLoyaltyMode: g.loyaltyMode,
        providerCashbackPercent: g.cashbackPercent,
        providerPointsPerBrl: g.pointsPerBrl,
        availableCashback: existingWallet?.cashback ?? 0,
        availablePoints: existingWallet?.points ?? 0,
        useCashback: parsed.data.useCashback,
        usePoints: parsed.data.usePoints,
        pointValueBrl,
        maxRedeemPercent,
      });
      const totalAmount = loyalty.finalPayableAmount;
      const baseSplit = calculateEcosystemSplit({
        grossAmount: totalAmount,
        method: parsed.data.paymentMethod as PaymentMethod,
        config: feeConfig,
      });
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
        method: parsed.data.paymentMethod as PaymentMethod,
        config: feeConfig,
        partnerCommissionsTotal: partnerCalc.totalPartnerCommissions,
      });

      grandTotal = roundMoney(grandTotal + split.grossAmount);
      grandPaymentFee = roundMoney(grandPaymentFee + split.paymentFeeAmount);
      grandEcosystemFee = roundMoney(
        grandEcosystemFee + split.ecosystemFeeAmount
      );
      grandTotalFee = roundMoney(grandTotalFee + split.totalFeeAmount);
      grandProviderNet = roundMoney(grandProviderNet + split.providerNetAmount);

      const orderInsertPayload: Record<string, unknown> = {
        checkout_group_id: checkoutGroupId,
        tutor_id: user.id,
        provider_id: g.providerId,
        delivery_method: g.deliveryMethod,
        delivery_address:
          g.deliveryMethod === "local_delivery" ||
          g.deliveryMethod === "express_uber_99" ||
          g.deliveryMethod === "melhor_envio"
            ? parsed.data.deliveryAddress ?? null
            : null,
        subtotal: roundMoney(subtotal),
        delivery_fee: effectiveDeliveryFee,
        total_amount: split.grossAmount,
        commission_amount: split.totalFeeAmount,
        provider_amount: split.providerNetAmount,
        status: "new",
        payment_status: "pending",
      };

      if (shippingServiceName) {
        orderInsertPayload.shipping_service_name = shippingServiceName;
        orderInsertPayload.shipping_company = shippingCompany;
        orderInsertPayload.shipping_estimated_days = shippingEstimatedDays;
      }

      const { data: createdOrder, error: ordErr } = await supabase
        .from("orders")
        .insert(orderInsertPayload)
        .select("id")
        .single();

      if (ordErr || !createdOrder) {
        return NextResponse.json(
          { error: "Erro ao registrar pedido: " + (ordErr?.message ?? "") },
          { status: 500 }
        );
      }

      createdSplitsPayload.push({
        orderId: createdOrder.id,
        providerId: g.providerId,
        providerName: g.providerName,
        split,
        partnerCalc,
      });

      await supabase.from("order_items").insert(
        g.items.map((it) => ({
          order_id: createdOrder.id,
          product_id: it.productId,
          product_name: it.productName,
          quantity: it.quantity,
          unit_price: it.unitPrice,
          commission_percent: split.ecosystemFeePercent,
        }))
      );

      // Baixa estoque com serviceClient (seguro no servidor)
      for (const it of g.items) {
        await serviceClient
          .from("products")
          .update({ stock_qty: Math.max(0, it.stockQty - it.quantity) })
          .eq("id", it.productId);
      }

      // Atualiza carteira de fidelidade (resgate e novos pontos/cashback)
      if (
        loyalty.cashbackRedeemed > 0 ||
        loyalty.pointsRedeemed > 0 ||
        loyalty.cashbackEarned > 0 ||
        loyalty.pointsEarned > 0
      ) {
        const nextPoints = Math.max(
          0,
          (existingWallet?.points ?? 0) -
            loyalty.pointsRedeemed +
            loyalty.pointsEarned
        );
        const nextCashback = Math.max(
          0,
          roundMoney(
            (existingWallet?.cashback ?? 0) -
              loyalty.cashbackRedeemed +
              loyalty.cashbackEarned
          )
        );
        const { data: upsertedWallet } = await serviceClient
          .from("loyalty_wallets")
          .upsert(
            {
              tutor_id: user.id,
              provider_id: g.providerId,
              points_balance: nextPoints,
              cashback_balance: nextCashback,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "tutor_id,provider_id" }
          )
          .select("id")
          .single();

        if (upsertedWallet?.id) {
          const txRows: Array<{
            wallet_id: string;
            tutor_id: string;
            provider_id: string;
            order_id: string;
            kind: string;
            points_delta: number;
            cashback_delta: number;
            description: string;
          }> = [];
          if (loyalty.cashbackRedeemed > 0) {
            txRows.push({
              wallet_id: upsertedWallet.id as string,
              tutor_id: user.id,
              provider_id: g.providerId,
              order_id: createdOrder.id,
              kind: "redeem_cashback",
              points_delta: 0,
              cashback_delta: -loyalty.cashbackRedeemed,
              description: "Resgate de cashback no pedido",
            });
          }
          if (loyalty.pointsRedeemed > 0) {
            txRows.push({
              wallet_id: upsertedWallet.id as string,
              tutor_id: user.id,
              provider_id: g.providerId,
              order_id: createdOrder.id,
              kind: "redeem_points",
              points_delta: -loyalty.pointsRedeemed,
              cashback_delta: 0,
              description: `Resgate de ${loyalty.pointsRedeemed} pontos (-R$ ${loyalty.pointsDiscountAmount.toFixed(2)})`,
            });
          }
          if (loyalty.cashbackEarned > 0) {
            txRows.push({
              wallet_id: upsertedWallet.id as string,
              tutor_id: user.id,
              provider_id: g.providerId,
              order_id: createdOrder.id,
              kind: "earn_cashback",
              points_delta: 0,
              cashback_delta: loyalty.cashbackEarned,
              description: `Cashback ganho (${g.cashbackPercent}%) na compra`,
            });
          }
          if (loyalty.pointsEarned > 0) {
            txRows.push({
              wallet_id: upsertedWallet.id as string,
              tutor_id: user.id,
              provider_id: g.providerId,
              order_id: createdOrder.id,
              kind: "earn_points",
              points_delta: loyalty.pointsEarned,
              cashback_delta: 0,
              description: `Pontos ganhos na compra (${loyalty.pointsEarned} pts)`,
            });
          }
          if (txRows.length > 0) {
            await serviceClient.from("loyalty_transactions").insert(txRows);
          }
        }
      }

      // Notifica a empresa (via serviceClient pois user_id != auth.uid())
      await serviceClient.from("notifications").insert({
        user_id: g.providerUserId,
        title: "Novo pedido na sua loja!",
        body: `Você recebeu um pedido de ${g.items.length} item(ns) no valor de R$ ${split.grossAmount.toFixed(
          2
        )} (repasse líquido R$ ${split.providerNetAmount.toFixed(2)}).`,
        link_url: "/painel/pedidos",
      });
    }

    const releaseAt = computeReleaseAtIso(
      parsed.data.paymentMethod,
      settings
    );

    const billingType =
      parsed.data.paymentMethod === "pix"
        ? "PIX"
        : parsed.data.paymentMethod === "credit_card"
        ? "CREDIT_CARD"
        : "BOLETO";

    let gatewayPaymentId: string | null = `sandbox_order_${Date.now()}`;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured() && grandTotal > 0) {
      let buyerDoc = (
        parsed.data.buyerCpfCnpj ||
        (profile?.document_number as string | null | undefined) ||
        ""
      ).replace(/\D/g, "");

      if (buyerDoc.length !== 11 && buyerDoc.length !== 14) {
        const { data: selfProv } = await serviceClient
          .from("providers")
          .select("document_number")
          .eq("user_id", user.id)
          .maybeSingle();
        buyerDoc = (selfProv?.document_number ?? "").replace(/\D/g, "");
      }

      if (buyerDoc.length !== 11 && buyerDoc.length !== 14) {
        return NextResponse.json(
          {
            error:
              "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para gerar o pagamento.",
          },
          { status: 400 }
        );
      }

      if (!profile?.document_number) {
        try {
          await serviceClient
            .from("profiles")
            .update({ document_number: buyerDoc })
            .eq("id", user.id);
        } catch {
          // ignora se a coluna ainda não existir
        }
      }

      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || "Cliente AXPET",
        email: profile?.email || user.email || "cliente@axpet.com.br",
        cpfCnpj: buyerDoc,
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType,
        value: grandTotal,
        description: `AXPET Loja — Pedido (${groups.size} loja${
          groups.size > 1 ? "s" : ""
        })`,
        externalReference: `order_group:${checkoutGroupId}`,
        providerWalletId: singleGroup?.walletId ?? null,
        providerNetValue: singleGroup ? grandProviderNet : undefined,
      });
      gatewayPaymentId = charge.gatewayPaymentId;
      pixQrCode = charge.pixQrCode;
      pixCopyPaste = charge.pixCopyPaste;
      invoiceUrl = charge.invoiceUrl;
    } else if (parsed.data.paymentMethod === "pix") {
      pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-loja-${checkoutGroupId.slice(
        0,
        8
      )}5204000053039865406${grandTotal.toFixed(
        2
      )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
    }

    const firstSplit = createdSplitsPayload[0]?.split;
    const { data: payment, error: payErr } = await supabase
      .from("payments")
      .insert({
        payer_id: user.id,
        provider_id: singleGroup?.providerId ?? null,
        reference_type: "order_group",
        reference_id: checkoutGroupId,
        gateway: "asaas",
        gateway_payment_id: gatewayPaymentId,
        method: parsed.data.paymentMethod,
        amount_total: grandTotal,
        platform_fee: grandTotalFee,
        payment_fee_percent: firstSplit?.paymentFeePercent ?? 0,
        payment_fee_amount: grandPaymentFee,
        ecosystem_fee_percent: firstSplit?.ecosystemFeePercent ?? 0,
        ecosystem_fee_amount: grandEcosystemFee,
        provider_net: grandProviderNet,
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
        { error: "Pedido salvo, mas houve erro ao gerar o pagamento." },
        { status: 500 }
      );
    }

    // Grava livro-razão sale_splits (1 registro por loja) e comissões MMN de parceiros
    for (const item of createdSplitsPayload) {
      const { data: insertedSplit } = await serviceClient
        .from("sale_splits")
        .insert({
          payment_id: payment.id,
          reference_type: "order",
          reference_id: item.orderId,
          provider_id: item.providerId,
          payer_id: user.id,
          payment_method: parsed.data.paymentMethod,
          gross_amount: item.split.grossAmount,
          payment_fee_percent: item.split.paymentFeePercent,
          payment_fee_amount: item.split.paymentFeeAmount,
          ecosystem_fee_percent: item.split.ecosystemFeePercent,
          ecosystem_fee_amount: item.split.ecosystemFeeAmount,
          provider_net_amount: item.split.providerNetAmount,
          partner_commissions_total: item.split.partnerCommissionsTotal,
          axpet_net_amount: item.split.axpetNetAmount,
          status: "pending",
          breakdown: {
            checkout_group_id: checkoutGroupId,
            provider_name: item.providerName,
            total_fee_percent: item.split.totalFeePercent,
            total_fee_amount: item.split.totalFeeAmount,
            attributed_partner_code: item.partnerCalc.attributedCode,
            partner_entries: item.partnerCalc.entries,
          },
        })
        .select("id")
        .single();

      if (insertedSplit?.id && item.partnerCalc.entries.length > 0) {
        await insertPartnerCommissions(serviceClient, {
          saleSplitId: insertedSplit.id as string,
          entries: item.partnerCalc.entries,
          releaseDays: partnerCfg.partner_commission_release_days,
        });
      }
    }

    const res = NextResponse.json({
      paymentId: payment.id,
      checkoutGroupId,
    });
    res.cookies.set("axpet_cart_v1", "[]", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro no checkout." },
      { status: 500 }
    );
  }
}

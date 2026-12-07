import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";

const checkoutSchema = z.object({
  deliveryByProvider: z.record(z.enum(["pickup", "local_delivery"])),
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
  paymentMethod: z.enum(["pix", "credit_card"]),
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
    const { data: products } = await supabase
      .from("products")
      .select(
        "id, provider_id, name, price, promo_price, stock_qty, is_active, categories(commission_percent), providers(id, user_id, business_name, offers_pickup, offers_local_delivery, local_delivery_fee, asaas_wallet_id)"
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
        walletId: string | null;
        deliveryMethod: "pickup" | "local_delivery";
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
        offers_pickup: boolean;
        offers_local_delivery: boolean;
        local_delivery_fee: number;
        asaas_wallet_id: string | null;
      };
      const cat = p.categories as unknown as {
        commission_percent?: number;
      } | null;

      const unitPrice =
        p.promo_price !== null && Number(p.promo_price) < Number(p.price)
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
          walletId: prov.asaas_wallet_id,
          deliveryMethod: chosenMethod,
          deliveryFee:
            chosenMethod === "local_delivery"
              ? Number(prov.local_delivery_fee || 0)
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
    const serviceClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    let grandTotal = 0;
    let grandCommission = 0;
    let grandProviderNet = 0;
    const singleGroup = groups.size === 1 ? Array.from(groups.values())[0] : null;

    for (const g of groups.values()) {
      const subtotal = g.items.reduce(
        (acc, it) => acc + it.unitPrice * it.quantity,
        0
      );
      const commissionAmount = g.items.reduce(
        (acc, it) =>
          acc +
          (it.commissionPercent > 0
            ? (it.unitPrice * it.quantity * it.commissionPercent) / 100
            : 0),
        0
      );
      const totalAmount = Number((subtotal + g.deliveryFee).toFixed(2));
      const commRounded = Number(commissionAmount.toFixed(2));
      const providerAmount = Number((totalAmount - commRounded).toFixed(2));

      grandTotal += totalAmount;
      grandCommission += commRounded;
      grandProviderNet += providerAmount;

      const { data: createdOrder, error: ordErr } = await supabase
        .from("orders")
        .insert({
          checkout_group_id: checkoutGroupId,
          tutor_id: user.id,
          provider_id: g.providerId,
          delivery_method: g.deliveryMethod,
          delivery_address:
            g.deliveryMethod === "local_delivery"
              ? parsed.data.deliveryAddress ?? null
              : null,
          subtotal: Number(subtotal.toFixed(2)),
          delivery_fee: g.deliveryFee,
          total_amount: totalAmount,
          commission_amount: commRounded,
          provider_amount: providerAmount,
          status: "new",
          payment_status: "pending",
        })
        .select("id")
        .single();

      if (ordErr || !createdOrder) {
        return NextResponse.json(
          { error: "Erro ao registrar pedido: " + (ordErr?.message ?? "") },
          { status: 500 }
        );
      }

      await supabase.from("order_items").insert(
        g.items.map((it) => ({
          order_id: createdOrder.id,
          product_id: it.productId,
          product_name: it.productName,
          quantity: it.quantity,
          unit_price: it.unitPrice,
          commission_percent: it.commissionPercent,
        }))
      );

      // Baixa estoque com serviceClient (seguro no servidor)
      for (const it of g.items) {
        await serviceClient
          .from("products")
          .update({ stock_qty: Math.max(0, it.stockQty - it.quantity) })
          .eq("id", it.productId);
      }

      // Notifica a empresa
      await supabase.from("notifications").insert({
        user_id: g.providerUserId,
        title: "Novo pedido na sua loja!",
        body: `Você recebeu um pedido de ${g.items.length} item(ns) no valor de R$ ${totalAmount.toFixed(
          2
        )}.`,
        link_url: "/painel/pedidos",
      });
    }

    // Cria pagamento único do checkout_group_id
    const [{ data: settings }, { data: profile }] = await Promise.all([
      supabase
        .from("platform_settings")
        .select("payout_release_days")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    const releaseDays = Number(settings?.payout_release_days ?? 2);
    const releaseAt = new Date(
      Date.now() + releaseDays * 24 * 60 * 60 * 1000
    ).toISOString();

    let gatewayPaymentId: string | null = `sandbox_order_${Date.now()}`;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured() && grandTotal > 0) {
      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || "Cliente AXPET",
        email: profile?.email || user.email || "cliente@axpet.com.br",
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType:
          parsed.data.paymentMethod === "pix" ? "PIX" : "CREDIT_CARD",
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
      )}5204000053039865406${grandTotal.toFixed(2)}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
    }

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
        amount_total: Number(grandTotal.toFixed(2)),
        platform_fee: Number(grandCommission.toFixed(2)),
        provider_net: Number(grandProviderNet.toFixed(2)),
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

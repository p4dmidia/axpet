import { NextResponse } from "next/server";
import { getRuntimeEnv } from "@/lib/env";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  calculateEcosystemSplit,
  DEFAULT_ECOSYSTEM_FEES,
  roundMoney,
  type PaymentMethod,
} from "@/lib/ecosystem-fees";

/**
 * Endpoint de renovação automática de assinaturas vencidas (next_billing_date <= hoje).
 * Pode ser chamado por um Cron (header x-cron-secret = CRON_SECRET) ou por um Admin logado.
 */
export async function POST(request: Request) {
  try {
    const expectedSecret = getRuntimeEnv("CRON_SECRET");
    const providedSecret = request.headers.get("x-cron-secret");
    const authorizedBySecret =
      Boolean(expectedSecret) && providedSecret === expectedSecret;

    if (!authorizedBySecret) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
      }
      const { data: prof } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .maybeSingle();
      if (!prof?.is_admin) {
        return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
      }
    }

    const admin = createAdminClient();
    const today = new Date().toISOString().slice(0, 10);

    const [{ data: dueSubs }, { data: settings }] = await Promise.all([
      admin
        .from("product_subscriptions")
        .select(
          "id, tutor_id, provider_id, product_id, quantity, interval_days, discount_percent, delivery_method, delivery_address, payment_method, products(name, price, promo_price, stock_qty, is_active), providers(user_id, local_delivery_fee)"
        )
        .eq("status", "active")
        .lte("next_billing_date", today)
        .limit(50),
      admin
        .from("platform_settings")
        .select(
          "fee_pix_percent, fee_credit_card_percent, fee_boleto_percent, ecosystem_fee_percent"
        )
        .eq("id", 1)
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

    let renewed = 0;
    let skippedOutOfStock = 0;

    for (const sub of dueSubs ?? []) {
      const prod = sub.products as unknown as {
        name: string;
        price: number;
        promo_price: number | null;
        stock_qty: number;
        is_active: boolean;
      } | null;
      const prov = sub.providers as unknown as {
        user_id: string;
        local_delivery_fee: number;
      } | null;

      if (!prod || !prod.is_active || prod.stock_qty < sub.quantity) {
        skippedOutOfStock++;
        continue;
      }

      const baseUnit =
        prod.promo_price !== null && Number(prod.promo_price) < Number(prod.price)
          ? Number(prod.promo_price)
          : Number(prod.price);
      const discUnit = roundMoney(
        baseUnit * (1 - Number(sub.discount_percent || 0) / 100)
      );
      const subtotal = roundMoney(discUnit * sub.quantity);
      const deliveryFee =
        sub.delivery_method === "local_delivery"
          ? Number(prov?.local_delivery_fee || 0)
          : 0;
      const split = calculateEcosystemSplit({
        grossAmount: roundMoney(subtotal + deliveryFee),
        method: (sub.payment_method || "pix") as PaymentMethod,
        config: feeConfig,
      });

      const checkoutGroupId = crypto.randomUUID();
      const { data: order } = await admin
        .from("orders")
        .insert({
          checkout_group_id: checkoutGroupId,
          tutor_id: sub.tutor_id,
          provider_id: sub.provider_id,
          delivery_method: sub.delivery_method,
          delivery_address: sub.delivery_address,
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

      if (!order) continue;

      await admin.from("order_items").insert({
        order_id: order.id,
        product_id: sub.product_id,
        product_name: `${prod.name} (Renovação ${sub.interval_days}d)`,
        quantity: sub.quantity,
        unit_price: discUnit,
        commission_percent: split.ecosystemFeePercent,
      });

      await admin
        .from("products")
        .update({ stock_qty: Math.max(0, prod.stock_qty - sub.quantity) })
        .eq("id", sub.product_id);

      const nextDate = new Date(
        Date.now() + Number(sub.interval_days) * 24 * 60 * 60 * 1000
      )
        .toISOString()
        .slice(0, 10);

      await admin
        .from("product_subscriptions")
        .update({
          next_billing_date: nextDate,
          last_order_id: order.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", sub.id);

      await admin.from("notifications").insert({
        user_id: sub.tutor_id,
        title: "Pedido recorrente gerado!",
        body: `Sua assinatura de ${prod.name} foi renovada. Próxima entrega prevista para ${nextDate}.`,
        link_url: "/pedidos",
      });

      renewed++;
    }

    return NextResponse.json({
      processedDate: today,
      renewed,
      skippedOutOfStock,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao renovar assinaturas.",
      },
      { status: 500 }
    );
  }
}

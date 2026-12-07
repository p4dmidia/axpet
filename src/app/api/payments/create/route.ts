import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";

const createPaymentSchema = z.object({
  reference_type: z.enum(["appointment", "order_group"]),
  reference_id: z.string().uuid("Referência inválida."),
  method: z.enum(["pix", "credit_card"]),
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

    const { reference_type, reference_id, method } = parsed.data;

    // Busca prazo de liberação de repasse na Config (0 = imediato)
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

    let amountTotal = 0;
    let platformFee = 0;
    let providerNet = 0;
    let providerId: string | null = null;
    let providerWalletId: string | null = null;
    let description = "Pagamento AXPET";

    if (reference_type === "appointment") {
      const { data: appt } = await supabase
        .from("appointments")
        .select(
          "id, tutor_id, provider_id, price_total, commission_amount, provider_amount, providers(business_name, asaas_wallet_id), services(name)"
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
      platformFee = Number(appt.commission_amount || 0);
      providerNet = Number(appt.provider_amount || 0);
      providerId = appt.provider_id;
      providerWalletId = prov?.asaas_wallet_id ?? null;
      description = `AXPET — ${srv?.name ?? "Serviço"} (${
        prov?.business_name ?? ""
      })`;
    } else {
      // order_group (usado na Etapa 9 - E-commerce Pet)
      const { data: orders } = await supabase
        .from("orders")
        .select("id, provider_id, total_amount, commission_amount, provider_amount")
        .eq("checkout_group_id", reference_id)
        .eq("tutor_id", user.id);

      if (!orders || orders.length === 0) {
        return NextResponse.json(
          { error: "Pedido não encontrado." },
          { status: 404 }
        );
      }

      amountTotal = orders.reduce((acc, o) => acc + Number(o.total_amount), 0);
      platformFee = orders.reduce(
        (acc, o) => acc + Number(o.commission_amount),
        0
      );
      providerNet = orders.reduce(
        (acc, o) => acc + Number(o.provider_amount),
        0
      );
      providerId = orders.length === 1 ? orders[0].provider_id : null;
      description = `AXPET Loja — Pedido (${orders.length} ${
        orders.length === 1 ? "loja" : "lojas"
      })`;
    }

    let gatewayPaymentId: string | null = null;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured() && amountTotal > 0) {
      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || "Tutor AXPET",
        email: profile?.email || user.email || "cliente@axpet.com.br",
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType: method === "pix" ? "PIX" : "CREDIT_CARD",
        value: amountTotal,
        description,
        externalReference: `${reference_type}:${reference_id}`,
        providerWalletId,
        providerNetValue: providerNet,
      });
      gatewayPaymentId = charge.gatewayPaymentId;
      pixQrCode = charge.pixQrCode;
      pixCopyPaste = charge.pixCopyPaste;
      invoiceUrl = charge.invoiceUrl;
    } else {
      // Modo Sandbox local (quando ASAAS_API_KEY ainda não foi informada)
      gatewayPaymentId = `sandbox_${Date.now()}`;
      if (method === "pix") {
        pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-sandbox-${reference_id.slice(
          0,
          8
        )}5204000053039865406${amountTotal.toFixed(2)}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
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
        amount_total: amountTotal,
        platform_fee: platformFee,
        provider_net: providerNet,
        status: amountTotal === 0 ? "confirmed" : "pending",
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

    if (reference_type === "appointment") {
      await supabase
        .from("appointments")
        .update({
          payment_status: amountTotal === 0 ? "paid" : "pending",
        })
        .eq("id", reference_id)
        .eq("tutor_id", user.id);
    }

    return NextResponse.json({
      payment,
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

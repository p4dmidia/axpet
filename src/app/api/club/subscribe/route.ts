import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";

const subscribeSchema = z.object({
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
        { error: "Faça login para assinar o Clube AXPet." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = subscribeSchema.safeParse(body);
    const method = parsed.success ? parsed.data.paymentMethod : "pix";

    const admin = createAdminClient();
    const [{ data: settings }, { data: profile }] = await Promise.all([
      admin
        .from("platform_settings")
        .select("club_enabled, club_monthly_price")
        .eq("id", 1)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("full_name, email")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (settings && !settings.club_enabled) {
      return NextResponse.json(
        { error: "O Clube AXPet está temporariamente pausado." },
        { status: 400 }
      );
    }

    const monthlyPrice = Math.max(0, Number(settings?.club_monthly_price ?? 19.9));
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: membership, error: memErr } = await admin
      .from("club_memberships")
      .upsert(
        {
          user_id: user.id,
          status: monthlyPrice === 0 ? "active" : "pending_payment",
          monthly_price: monthlyPrice,
          started_at: monthlyPrice === 0 ? nowIso : null,
          expires_at: monthlyPrice === 0 ? expiresIso : null,
          updated_at: nowIso,
        },
        { onConflict: "user_id" }
      )
      .select("id, status")
      .single();

    if (memErr || !membership) {
      return NextResponse.json(
        { error: "Erro ao iniciar assinatura do Clube: " + (memErr?.message ?? "") },
        { status: 500 }
      );
    }

    if (monthlyPrice === 0) {
      return NextResponse.json({
        membershipId: membership.id,
        status: "active",
        paymentId: null,
      });
    }

    const billingType =
      method === "pix"
        ? "PIX"
        : method === "boleto"
        ? "BOLETO"
        : "CREDIT_CARD";

    let gatewayPaymentId: string | null = `sandbox_club_${Date.now()}`;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured()) {
      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || "Assinante Clube AXPET",
        email: profile?.email || user.email || "clube@axpet.com.br",
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType,
        value: monthlyPrice,
        description: "Clube de Descontos AXPet (Mensal)",
        externalReference: `club_subscription:${membership.id}`,
      });
      gatewayPaymentId = charge.gatewayPaymentId;
      pixQrCode = charge.pixQrCode;
      pixCopyPaste = charge.pixCopyPaste;
      invoiceUrl = charge.invoiceUrl;
    } else if (method === "pix") {
      pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-clube-${membership.id.slice(
        0,
        8
      )}5204000053039865406${monthlyPrice.toFixed(
        2
      )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
    }

    const { data: payment, error: payErr } = await admin
      .from("payments")
      .insert({
        payer_id: user.id,
        provider_id: null,
        reference_type: "club_subscription",
        reference_id: membership.id,
        gateway: "asaas",
        gateway_payment_id: gatewayPaymentId,
        method,
        amount_total: monthlyPrice,
        platform_fee: monthlyPrice,
        payment_fee_percent: 0,
        payment_fee_amount: 0,
        ecosystem_fee_percent: 100,
        ecosystem_fee_amount: monthlyPrice,
        provider_net: 0,
        status: "pending",
        pix_qr_code: pixQrCode,
        pix_copy_paste: pixCopyPaste,
        invoice_url: invoiceUrl,
      })
      .select("id")
      .single();

    if (payErr || !payment) {
      return NextResponse.json(
        { error: "Erro ao gerar cobrança do Clube." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      membershipId: membership.id,
      status: "pending_payment",
      paymentId: payment.id,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao assinar Clube AXPet.",
      },
      { status: 500 }
    );
  }
}

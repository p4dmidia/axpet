import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";

const buySchema = z.object({
  packageId: z.string().uuid("Pacote inválido."),
  paymentMethod: z.enum(["pix", "credit_card", "boleto"]).default("pix"),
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
    const parsed = buySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const [{ data: provider }, { data: pkg }, { data: profile }] =
      await Promise.all([
        admin
          .from("providers")
          .select("id, business_name, ad_credits_balance, document_number")
          .eq("user_id", user.id)
          .maybeSingle(),
        admin
          .from("ad_credit_packages")
          .select("id, name, credits, price, is_active")
          .eq("id", parsed.data.packageId)
          .eq("is_active", true)
          .maybeSingle(),
        admin
          .from("profiles")
          .select("full_name, email")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

    if (!provider) {
      return NextResponse.json(
        { error: "Perfil profissional/empresa não encontrado." },
        { status: 403 }
      );
    }
    if (!pkg) {
      return NextResponse.json(
        { error: "Pacote de créditos não encontrado ou inativo." },
        { status: 404 }
      );
    }

    const price = Math.max(0, Number(pkg.price || 0));
    const credits = Number(pkg.credits || 0);

    if (price === 0) {
      const nextBalance = Number(provider.ad_credits_balance || 0) + credits;
      await admin
        .from("providers")
        .update({ ad_credits_balance: nextBalance })
        .eq("id", provider.id);
      await admin.from("ad_credit_transactions").insert({
        provider_id: provider.id,
        kind: "purchase",
        credits_delta: credits,
        description: `Crédito gratuito — ${pkg.name} (+${credits} créditos)`,
      });
      return NextResponse.json({ paymentId: null, newBalance: nextBalance });
    }

    const method = parsed.data.paymentMethod;
    const billingType =
      method === "pix"
        ? "PIX"
        : method === "boleto"
        ? "BOLETO"
        : "CREDIT_CARD";

    let gatewayPaymentId: string | null = `sandbox_ads_${Date.now()}`;
    let pixQrCode: string | null = null;
    let pixCopyPaste: string | null = null;
    let invoiceUrl: string | null = null;

    if (isAsaasConfigured()) {
      const customerId = await ensureAsaasCustomer({
        name: profile?.full_name || provider.business_name,
        email: profile?.email || user.email || "empresa@axpet.com.br",
        cpfCnpj: provider.document_number || undefined,
      });
      const charge = await createAsaasCharge({
        customerId,
        billingType,
        value: price,
        description: `AXPET Anúncios — ${pkg.name} (${credits} créditos)`,
        externalReference: `ad_credits:${pkg.id}`,
      });
      gatewayPaymentId = charge.gatewayPaymentId;
      pixQrCode = charge.pixQrCode;
      pixCopyPaste = charge.pixCopyPaste;
      invoiceUrl = charge.invoiceUrl;
    } else if (method === "pix") {
      pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-ads-${pkg.id.slice(
        0,
        8
      )}5204000053039865406${price.toFixed(
        2
      )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
    }

    const { data: payment, error: payErr } = await admin
      .from("payments")
      .insert({
        payer_id: user.id,
        provider_id: provider.id,
        reference_type: "ad_credits",
        reference_id: pkg.id,
        gateway: "asaas",
        gateway_payment_id: gatewayPaymentId,
        method,
        amount_total: price,
        platform_fee: price,
        payment_fee_percent: 0,
        payment_fee_amount: 0,
        ecosystem_fee_percent: 100,
        ecosystem_fee_amount: price,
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
        { error: "Erro ao gerar pagamento do pacote." },
        { status: 500 }
      );
    }

    return NextResponse.json({ paymentId: payment.id });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao comprar créditos.",
      },
      { status: 500 }
    );
  }
}

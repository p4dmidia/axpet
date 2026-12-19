import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getRuntimeEnv } from "@/lib/env";
import { releaseDueCommissionsByPayment } from "@/lib/partner-commissions";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (getRuntimeEnv("ALLOW_SANDBOX") !== "true") {
    return NextResponse.json(
      {
        error:
          "Confirmação sandbox desativada em produção (ALLOW_SANDBOX != true).",
      },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: actorProfile } = await admin
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!actorProfile?.is_admin) {
      return NextResponse.json(
        { error: "Apenas administradores podem confirmar pagamentos sandbox." },
        { status: 403 }
      );
    }

    const { data: payment } = await admin
      .from("payments")
      .select("id, payer_id, provider_id, reference_type, reference_id, status")
      .eq("id", id)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json(
        { error: "Pagamento não encontrado." },
        { status: 404 }
      );
    }

    const { data: transitioned } = await admin
      .from("payments")
      .update({ status: "confirmed", updated_at: new Date().toISOString() })
      .eq("id", payment.id)
      .neq("status", "confirmed")
      .select("id");

    if (!transitioned || transitioned.length === 0) {
      return NextResponse.json({ ok: true, alreadyConfirmed: true });
    }

    await admin
      .from("sale_splits")
      .update({ status: "confirmed" })
      .eq("payment_id", payment.id);
    await releaseDueCommissionsByPayment(admin, payment.id);

    if (payment.reference_type === "appointment") {
      await admin
        .from("appointments")
        .update({ payment_status: "paid" })
        .eq("id", payment.reference_id);
    } else if (payment.reference_type === "partner_plan") {
      await admin
        .from("partners")
        .update({
          status: "pending_approval",
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.reference_id)
        .eq("status", "pending_payment");
    } else if (payment.reference_type === "event_order") {
      await admin
        .from("event_tickets")
        .update({ status: "valid" })
        .eq("order_group_id", payment.reference_id)
        .eq("status", "pending_payment");
    } else if (payment.reference_type === "club_subscription") {
      const nowIso = new Date().toISOString();
      const expiresIso = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ).toISOString();
      await admin
        .from("club_memberships")
        .update({
          status: "active",
          started_at: nowIso,
          expires_at: expiresIso,
          updated_at: nowIso,
        })
        .eq("id", payment.reference_id);
    } else if (payment.reference_type === "ad_credits") {
      const { data: pkg } = await admin
        .from("ad_credit_packages")
        .select("name, credits")
        .eq("id", payment.reference_id)
        .maybeSingle();
      const { data: prov } = await admin
        .from("providers")
        .select("id, ad_credits_balance")
        .eq("id", payment.provider_id)
        .maybeSingle();
      if (pkg && prov) {
        const nextBal = Number(prov.ad_credits_balance || 0) + Number(pkg.credits || 0);
        await admin
          .from("providers")
          .update({ ad_credits_balance: nextBal })
          .eq("id", prov.id);
        await admin.from("ad_credit_transactions").insert({
          provider_id: prov.id,
          payment_id: payment.id,
          kind: "purchase",
          credits_delta: Number(pkg.credits || 0),
          description: `Compra de créditos — ${pkg.name} (+${pkg.credits})`,
        });
      }
    } else {
      await admin
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("checkout_group_id", payment.reference_id);
    }

    await admin.from("notifications").insert({
      user_id: payment.payer_id,
      title: "Pagamento confirmado!",
      body:
        payment.reference_type === "partner_plan"
          ? "Pagamento da taxa de adesão confirmado! Sua inscrição de parceiro foi enviada para análise."
          : payment.reference_type === "event_order"
          ? "Seus ingressos foram liberados com QR Code em Meus Ingressos!"
          : payment.reference_type === "club_subscription"
          ? "Bem-vindo ao Clube AXPet! Seus descontos exclusivos já estão ativos."
          : payment.reference_type === "ad_credits"
          ? "Seus créditos de anúncios foram creditados! Já pode ativar destaques."
          : "Seu pagamento (modo sandbox) foi confirmado com sucesso.",
      link_url:
        payment.reference_type === "appointment"
          ? "/agenda"
          : payment.reference_type === "partner_plan"
          ? "/parceiros"
          : payment.reference_type === "event_order"
          ? "/ingressos"
          : payment.reference_type === "club_subscription"
          ? "/carteira"
          : payment.reference_type === "ad_credits"
          ? "/painel/anuncios"
          : "/pedidos",
    });

    return NextResponse.json({ status: "confirmed" });
  } catch {
    return NextResponse.json(
      { error: "Erro ao confirmar pagamento sandbox." },
      { status: 500 }
    );
  }
}

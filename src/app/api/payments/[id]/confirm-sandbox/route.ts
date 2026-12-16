import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAsaasConfigured } from "@/lib/asaas";
import { releaseDueCommissionsByPayment } from "@/lib/partner-commissions";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (isAsaasConfigured()) {
    return NextResponse.json(
      {
        error:
          "Confirmação sandbox desativada pois a integração real com o Asaas está ativa.",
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

    const { data: payment } = await supabase
      .from("payments")
      .select("id, payer_id, reference_type, reference_id, status")
      .eq("id", id)
      .eq("payer_id", user.id)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json(
        { error: "Pagamento não encontrado." },
        { status: 404 }
      );
    }

    await supabase
      .from("payments")
      .update({ status: "confirmed", updated_at: new Date().toISOString() })
      .eq("id", payment.id);

    const admin = createAdminClient();
    await admin
      .from("sale_splits")
      .update({ status: "confirmed" })
      .eq("payment_id", payment.id);
    await releaseDueCommissionsByPayment(admin, payment.id);

    if (payment.reference_type === "appointment") {
      await supabase
        .from("appointments")
        .update({ payment_status: "paid" })
        .eq("id", payment.reference_id)
        .eq("tutor_id", user.id);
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
    } else {
      await supabase
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("checkout_group_id", payment.reference_id)
        .eq("tutor_id", user.id);
    }

    await supabase.from("notifications").insert({
      user_id: user.id,
      title: "Pagamento confirmado!",
      body:
        payment.reference_type === "partner_plan"
          ? "Pagamento da taxa de adesão confirmado! Sua inscrição de parceiro foi enviada para análise."
          : payment.reference_type === "event_order"
          ? "Seus ingressos foram liberados com QR Code em Meus Ingressos!"
          : payment.reference_type === "club_subscription"
          ? "Bem-vindo ao Clube AXPet! Seus descontos exclusivos já estão ativos."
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

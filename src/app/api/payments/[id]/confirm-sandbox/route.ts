import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAsaasConfigured } from "@/lib/asaas";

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

    if (payment.reference_type === "appointment") {
      await supabase
        .from("appointments")
        .update({ payment_status: "paid" })
        .eq("id", payment.reference_id)
        .eq("tutor_id", user.id);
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
      body: "Seu pagamento (modo sandbox) foi confirmado com sucesso.",
      link_url:
        payment.reference_type === "appointment" ? "/agenda" : "/pedidos",
    });

    return NextResponse.json({ status: "confirmed" });
  } catch {
    return NextResponse.json(
      { error: "Erro ao confirmar pagamento sandbox." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
    if (expectedToken) {
      const received = request.headers.get("asaas-access-token");
      if (received !== expectedToken) {
        return NextResponse.json({ error: "Token inválido." }, { status: 401 });
      }
    }

    const body = await request.json();
    const event = body?.event as string | undefined;
    const gatewayId = body?.payment?.id as string | undefined;

    if (!event || !gatewayId) {
      return NextResponse.json({ ok: true });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json(
        { error: "Supabase service key não configurada." },
        { status: 500 }
      );
    }

    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: payment } = await supabase
      .from("payments")
      .select("id, payer_id, provider_id, reference_type, reference_id")
      .eq("gateway_payment_id", gatewayId)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json({ ok: true });
    }

    let nextStatus: "confirmed" | "failed" | "refunded" | null = null;
    if (event === "PAYMENT_RECEIVED" || event === "PAYMENT_CONFIRMED") {
      nextStatus = "confirmed";
    } else if (event === "PAYMENT_REFUNDED") {
      nextStatus = "refunded";
    } else if (event === "PAYMENT_OVERDUE" || event === "PAYMENT_DELETED") {
      nextStatus = "failed";
    }

    if (!nextStatus) {
      return NextResponse.json({ ok: true });
    }

    await supabase
      .from("payments")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", payment.id);

    const entityPaymentStatus =
      nextStatus === "confirmed"
        ? "paid"
        : nextStatus === "refunded"
        ? "refunded"
        : "unpaid";

    if (payment.reference_type === "appointment") {
      await supabase
        .from("appointments")
        .update({ payment_status: entityPaymentStatus })
        .eq("id", payment.reference_id);
    } else {
      await supabase
        .from("orders")
        .update({ payment_status: entityPaymentStatus })
        .eq("checkout_group_id", payment.reference_id);
    }

    if (nextStatus === "confirmed") {
      await supabase.from("notifications").insert({
        user_id: payment.payer_id,
        title: "Pagamento confirmado!",
        body: "Seu pagamento na AXPET foi confirmado com sucesso.",
        link_url:
          payment.reference_type === "appointment" ? "/agenda" : "/pedidos",
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Erro no processamento do webhook." },
      { status: 500 }
    );
  }
}

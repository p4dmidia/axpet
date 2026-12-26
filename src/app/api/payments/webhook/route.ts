import { NextResponse } from "next/server";
import { getRuntimeEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import {
  releaseDueCommissionsByPayment,
  reversePartnerCommissionsByPayment,
} from "@/lib/partner-commissions";
import { computeSafeReleaseAtFromAsaas } from "@/lib/payout-schedule";

export async function POST(request: Request) {
  try {
    const expectedToken = getRuntimeEnv("ASAAS_WEBHOOK_TOKEN");
    if (!expectedToken) {
      return NextResponse.json(
        { error: "Webhook não configurado (ASAAS_WEBHOOK_TOKEN ausente)." },
        { status: 503 }
      );
    }

    const received = request.headers.get("asaas-access-token");
    if (!received || received !== expectedToken) {
      return NextResponse.json(
        { error: "Token de webhook ausente ou inválido." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const event = body?.event as string | undefined;
    const gatewayId = body?.payment?.id as string | undefined;
    const rawEventId = body?.id ? String(body.id) : null;

    if (!event || !gatewayId) {
      return NextResponse.json({ ok: true });
    }

    const supabase = createAdminClient();

    // 1. Deduplicação de evento por event_key (id do evento Asaas ou gatewayId:event)
    const eventKey = rawEventId ? `evt:${rawEventId}` : `${gatewayId}:${event}`;
    const { error: dedupErr } = await supabase
      .from("payment_webhook_events")
      .insert({
        event_key: eventKey,
        gateway_payment_id: gatewayId,
        event_type: event,
      });

    if (dedupErr && dedupErr.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const { data: payment } = await supabase
      .from("payments")
      .select(
        "id, payer_id, provider_id, reference_type, reference_id, status, release_at"
      )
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

    const asaasCreditDate =
      (body?.payment?.creditDate as string | undefined) ||
      (body?.payment?.estimatedCreditDate as string | undefined) ||
      null;
    const safeReleaseAt =
      nextStatus === "confirmed"
        ? computeSafeReleaseAtFromAsaas({
            asaasCreditDate,
            existingReleaseAt: payment.release_at,
            safetyMarginDays: 2,
          })
        : payment.release_at;

    // 2. Transição atômica: só aplica efeitos se o status realmente mudou
    // (impede créditos em dobro quando Asaas envia PAYMENT_CONFIRMED e depois PAYMENT_RECEIVED)
    const { data: updatedRows } = await supabase
      .from("payments")
      .update({
        status: nextStatus,
        ...(safeReleaseAt ? { release_at: safeReleaseAt } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id)
      .neq("status", nextStatus)
      .select("id");

    if (!updatedRows || updatedRows.length === 0) {
      return NextResponse.json({ ok: true, alreadyProcessed: true });
    }

    if (nextStatus === "confirmed" || nextStatus === "refunded") {
      await supabase
        .from("sale_splits")
        .update({ status: nextStatus })
        .eq("payment_id", payment.id);
    }

    if (nextStatus === "confirmed") {
      await releaseDueCommissionsByPayment(supabase, payment.id);
    } else if (nextStatus === "refunded" || nextStatus === "failed") {
      await reversePartnerCommissionsByPayment(supabase, payment.id);
    }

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
    } else if (payment.reference_type === "partner_plan") {
      if (nextStatus === "confirmed") {
        await supabase
          .from("partners")
          .update({
            status: "pending_approval",
            updated_at: new Date().toISOString(),
          })
          .eq("id", payment.reference_id)
          .eq("status", "pending_payment");
      }
    } else if (payment.reference_type === "event_order") {
      if (nextStatus === "confirmed") {
        await supabase
          .from("event_tickets")
          .update({ status: "valid" })
          .eq("order_group_id", payment.reference_id)
          .eq("status", "pending_payment");
      } else if (nextStatus === "refunded" || nextStatus === "failed") {
        await supabase
          .from("event_tickets")
          .update({ status: "cancelled" })
          .eq("order_group_id", payment.reference_id)
          .neq("status", "checked_in");
      }
    } else if (payment.reference_type === "club_subscription") {
      if (nextStatus === "confirmed") {
        const nowIso = new Date().toISOString();
        const expiresIso = new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ).toISOString();
        await supabase
          .from("club_memberships")
          .update({
            status: "active",
            started_at: nowIso,
            expires_at: expiresIso,
            updated_at: nowIso,
          })
          .eq("id", payment.reference_id);
      }
    } else if (payment.reference_type === "ad_credits") {
      if (nextStatus === "confirmed" && payment.provider_id) {
        const { data: pkg } = await supabase
          .from("ad_credit_packages")
          .select("name, credits")
          .eq("id", payment.reference_id)
          .maybeSingle();
        const { data: prov } = await supabase
          .from("providers")
          .select("id, ad_credits_balance")
          .eq("id", payment.provider_id)
          .maybeSingle();
        if (pkg && prov) {
          const nextBal =
            Number(prov.ad_credits_balance || 0) + Number(pkg.credits || 0);
          await supabase
            .from("providers")
            .update({ ad_credits_balance: nextBal })
            .eq("id", prov.id);
          await supabase.from("ad_credit_transactions").insert({
            provider_id: prov.id,
            payment_id: payment.id,
            kind: "purchase",
            credits_delta: Number(pkg.credits || 0),
            description: `Compra de créditos — ${pkg.name} (+${pkg.credits})`,
          });
        }
      }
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
        body:
          payment.reference_type === "partner_plan"
            ? "Pagamento da adesão confirmado! Sua inscrição de parceiro foi enviada para análise."
            : payment.reference_type === "event_order"
            ? "Seus ingressos foram liberados com QR Code em Meus Ingressos!"
            : payment.reference_type === "club_subscription"
            ? "Clube AXPet ativado! Aproveite seus descontos exclusivos."
            : payment.reference_type === "ad_credits"
            ? "Seus créditos de anúncios foram creditados! Já pode ativar destaques."
            : "Seu pagamento na AXPET foi confirmado com sucesso.",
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
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Erro no processamento do webhook." },
      { status: 500 }
    );
  }
}

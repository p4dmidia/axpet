import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";
import {
  calculateEventTicketPricing,
  generateTicketQrToken,
  type EventFeeMode,
} from "@/lib/event-fees";

const purchaseSchema = z.object({
  eventId: z.string().uuid("Evento inválido."),
  lotId: z.string().uuid("Lote inválido."),
  quantity: z.number().int().min(1).max(10),
  attendeeName: z
    .string()
    .trim()
    .min(2, "Informe o nome do participante.")
    .max(120),
  attendeeEmail: z.string().trim().email("E-mail inválido.").optional().or(z.literal("")),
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
        { error: "Faça login para garantir seu ingresso." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = purchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { eventId, lotId, quantity, attendeeName, attendeeEmail, paymentMethod } =
      parsed.data;

    const admin = createAdminClient();

    const [{ data: event }, { data: lot }, { data: settings }, { data: profile }] =
      await Promise.all([
        admin
          .from("events")
          .select("id, slug, title, approval_status, is_published, promoter_id")
          .eq("id", eventId)
          .maybeSingle(),
        admin
          .from("event_ticket_lots")
          .select("id, event_id, name, price, quantity_total, quantity_sold, is_active")
          .eq("id", lotId)
          .eq("event_id", eventId)
          .maybeSingle(),
        admin
          .from("platform_settings")
          .select("event_fee_percent, event_fee_mode, event_payout_release_days")
          .eq("id", 1)
          .maybeSingle(),
        admin
          .from("profiles")
          .select("full_name, email")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

    if (!event || event.approval_status !== "approved" || !event.is_published) {
      return NextResponse.json(
        { error: "Este evento não está disponível para venda no momento." },
        { status: 404 }
      );
    }

    if (!lot || !lot.is_active) {
      return NextResponse.json(
        { error: "Lote de ingressos não encontrado ou encerrado." },
        { status: 404 }
      );
    }

    const available = Number(lot.quantity_total) - Number(lot.quantity_sold);
    if (available < quantity) {
      return NextResponse.json(
        {
          error:
            available <= 0
              ? "Este lote está esgotado."
              : `Restam apenas ${available} ingresso(s) neste lote.`,
        },
        { status: 409 }
      );
    }

    const feePercent = Number(settings?.event_fee_percent ?? 10);
    const feeMode = (settings?.event_fee_mode ?? "add") as EventFeeMode;
    const pricing = calculateEventTicketPricing({
      ticketPrice: Number(lot.price || 0),
      quantity,
      feePercent,
      feeMode,
    });

    const orderGroupId = crypto.randomUUID();
    const isFree = pricing.buyerTotal === 0;
    const emailFinal = attendeeEmail || profile?.email || user.email || "";

    let paymentId: string | null = null;

    if (!isFree) {
      const billingType =
        paymentMethod === "pix"
          ? "PIX"
          : paymentMethod === "boleto"
          ? "BOLETO"
          : "CREDIT_CARD";
      const description = `AXPET Evento — ${event.title} (${quantity}x ${lot.name})`;

      let gatewayPaymentId: string | null = `sandbox_event_${Date.now()}`;
      let invoiceUrl: string | null = null;
      let pixQrCode: string | null = null;
      let pixCopyPaste: string | null = null;

      if (isAsaasConfigured()) {
        const customerId = await ensureAsaasCustomer({
          name: profile?.full_name || attendeeName,
          email: emailFinal || "cliente@axpet.com.br",
        });
        const charge = await createAsaasCharge({
          customerId,
          billingType,
          value: pricing.buyerTotal,
          description,
          externalReference: `event_order:${orderGroupId}`,
        });
        gatewayPaymentId = charge.gatewayPaymentId;
        invoiceUrl = charge.invoiceUrl;
        pixQrCode = charge.pixQrCode;
        pixCopyPaste = charge.pixCopyPaste;
      } else if (paymentMethod === "pix") {
        pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136axpet-evento-${orderGroupId.slice(
          0,
          8
        )}5204000053039865406${pricing.buyerTotal.toFixed(
          2
        )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
      }

      const releaseDays = Number(settings?.event_payout_release_days ?? 3);
      const releaseAt = new Date(
        Date.now() + releaseDays * 24 * 60 * 60 * 1000
      ).toISOString();

      const { data: payment, error: payErr } = await admin
        .from("payments")
        .insert({
          payer_id: user.id,
          provider_id: null,
          reference_type: "event_order",
          reference_id: orderGroupId,
          gateway: "asaas",
          gateway_payment_id: gatewayPaymentId,
          method: paymentMethod,
          amount_total: pricing.buyerTotal,
          platform_fee: pricing.totalPlatformFee,
          payment_fee_percent: 0,
          payment_fee_amount: 0,
          ecosystem_fee_percent: pricing.feePercent,
          ecosystem_fee_amount: pricing.totalPlatformFee,
          provider_net: pricing.promoterNet,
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
          { error: "Erro ao gerar pagamento do ingresso: " + (payErr?.message ?? "") },
          { status: 500 }
        );
      }
      paymentId = payment.id;

      // Registra no livro-razão sale_splits
      await admin.from("sale_splits").insert({
        payment_id: payment.id,
        reference_type: "event_order",
        reference_id: orderGroupId,
        provider_id: null,
        payer_id: user.id,
        payment_method: paymentMethod,
        gross_amount: pricing.buyerTotal,
        payment_fee_percent: 0,
        payment_fee_amount: 0,
        ecosystem_fee_percent: pricing.feePercent,
        ecosystem_fee_amount: pricing.totalPlatformFee,
        provider_net_amount: pricing.promoterNet,
        partner_commissions_total: 0,
        axpet_net_amount: pricing.totalPlatformFee,
        status: "pending",
        breakdown: {
          event_id: event.id,
          event_title: event.title,
          lot_name: lot.name,
          quantity,
          fee_mode: pricing.feeMode,
          unit_ticket_price: pricing.unitTicketPrice,
        },
      });
    }

    // Emite os ingressos (1 por unidade, cada um com QR Code único)
    const ticketsToInsert = Array.from({ length: quantity }).map(() => ({
      event_id: event.id,
      lot_id: lot.id,
      buyer_id: user.id,
      payment_id: paymentId,
      order_group_id: orderGroupId,
      attendee_name: attendeeName,
      attendee_email: emailFinal,
      qr_code_token: generateTicketQrToken(event.slug as string),
      ticket_price: pricing.unitTicketPrice,
      platform_fee: pricing.unitPlatformFee,
      buyer_total: pricing.unitBuyerTotal,
      promoter_net: pricing.unitPromoterNet,
      fee_mode: pricing.feeMode,
      status: isFree ? "valid" : "pending_payment",
    }));

    const { error: tickErr } = await admin
      .from("event_tickets")
      .insert(ticketsToInsert);

    if (tickErr) {
      return NextResponse.json(
        { error: "Erro ao emitir ingressos: " + tickErr.message },
        { status: 500 }
      );
    }

    // Atualiza quantidade vendida no lote
    await admin
      .from("event_ticket_lots")
      .update({ quantity_sold: Number(lot.quantity_sold) + quantity })
      .eq("id", lot.id);

    if (isFree) {
      await admin.from("notifications").insert({
        user_id: user.id,
        title: "Ingresso confirmado!",
        body: `Seu ingresso gratuito para "${event.title}" já está disponível em Meus Ingressos.`,
        link_url: "/ingressos",
      });
    }

    return NextResponse.json({
      orderGroupId,
      paymentId,
      isFree,
      pricing,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao processar ingresso.",
      },
      { status: 500 }
    );
  }
}

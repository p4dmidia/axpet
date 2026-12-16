import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const checkinSchema = z.object({
  eventId: z.string().uuid("Evento inválido."),
  qrCodeToken: z.string().trim().min(4, "Informe o código do ingresso."),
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
    const parsed = checkinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Código inválido." },
        { status: 400 }
      );
    }

    const { eventId, qrCodeToken } = parsed.data;
    const cleanToken = qrCodeToken.trim().toUpperCase();
    const admin = createAdminClient();

    // Verifica se o usuário é o promotor dono do evento ou Admin
    const [{ data: profile }, { data: event }] = await Promise.all([
      admin
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .maybeSingle(),
      admin
        .from("events")
        .select("id, title, event_promoters(user_id)")
        .eq("id", eventId)
        .maybeSingle(),
    ]);

    if (!event) {
      return NextResponse.json(
        { error: "Evento não encontrado." },
        { status: 404 }
      );
    }

    const promoter = event.event_promoters as unknown as {
      user_id?: string;
    } | null;

    if (!profile?.is_admin && promoter?.user_id !== user.id) {
      return NextResponse.json(
        { error: "Você não tem permissão para fazer check-in neste evento." },
        { status: 403 }
      );
    }

    const { data: ticket } = await admin
      .from("event_tickets")
      .select(
        "id, event_id, attendee_name, attendee_email, qr_code_token, status, checked_in_at, event_ticket_lots(name)"
      )
      .eq("event_id", eventId)
      .ilike("qr_code_token", cleanToken)
      .maybeSingle();

    if (!ticket) {
      return NextResponse.json(
        { error: "Ingresso não encontrado para este evento." },
        { status: 404 }
      );
    }

    if (ticket.status === "pending_payment") {
      return NextResponse.json(
        { error: "Este ingresso ainda está aguardando confirmação de pagamento." },
        { status: 409 }
      );
    }

    if (ticket.status === "cancelled") {
      return NextResponse.json(
        { error: "Este ingresso foi cancelado." },
        { status: 409 }
      );
    }

    if (ticket.status === "checked_in") {
      const when = ticket.checked_in_at
        ? new Date(ticket.checked_in_at).toLocaleString("pt-BR")
        : "anteriormente";
      return NextResponse.json(
        {
          error: `ENTRADA JÁ UTILIZADA! Ingresso de ${ticket.attendee_name} já fez check-in em ${when}.`,
          alreadyCheckedIn: true,
        },
        { status: 409 }
      );
    }

    // Atualização atômica anti-duplicidade (só atualiza se ainda estiver 'valid')
    const nowIso = new Date().toISOString();
    const { data: updated } = await admin
      .from("event_tickets")
      .update({
        status: "checked_in",
        checked_in_at: nowIso,
        checked_in_by: user.id,
      })
      .eq("id", ticket.id)
      .eq("status", "valid")
      .select("id")
      .maybeSingle();

    if (!updated) {
      return NextResponse.json(
        { error: "Este ingresso já foi validado em outra leitura simultânea." },
        { status: 409 }
      );
    }

    const lot = ticket.event_ticket_lots as unknown as { name?: string } | null;

    return NextResponse.json({
      ok: true,
      ticket: {
        id: ticket.id,
        attendee_name: ticket.attendee_name,
        lot_name: lot?.name ?? "Ingresso",
        qr_code_token: ticket.qr_code_token,
        checked_in_at: nowIso,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao validar check-in." },
      { status: 500 }
    );
  }
}

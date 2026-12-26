import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const statusSchema = z.object({
  action: z.enum(["confirm", "complete", "cancel"]),
  reason: z.string().max(400).optional().default(""),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
    }

    const { action, reason } = parsed.data;

    const { data: appt } = await supabase
      .from("appointments")
      .select(
        "id, tutor_id, provider_id, starts_at, status, providers(user_id, business_name), services(name), pets(name)"
      )
      .eq("id", id)
      .maybeSingle();

    if (!appt) {
      return NextResponse.json(
        { error: "Agendamento não encontrado." },
        { status: 404 }
      );
    }

    const prov = appt.providers as unknown as {
      user_id: string;
      business_name: string;
    } | null;
    const srv = appt.services as unknown as { name: string } | null;
    const pet = appt.pets as unknown as { name: string } | null;

    const isTutor = appt.tutor_id === user.id;
    const isProvider = prov?.user_id === user.id;

    if (!isTutor && !isProvider) {
      return NextResponse.json(
        { error: "Você não tem permissão para alterar este agendamento." },
        { status: 403 }
      );
    }

    if (action === "confirm") {
      if (!isProvider || appt.status !== "pending_confirmation") {
        return NextResponse.json(
          { error: "Somente o profissional pode confirmar agendamentos pendentes." },
          { status: 400 }
        );
      }

      const { error } = await supabase
        .from("appointments")
        .update({ status: "confirmed" })
        .eq("id", id);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      await createAdminClient().from("notifications").insert({
        user_id: appt.tutor_id,
        title: "Agendamento confirmado!",
        body: `${prov?.business_name ?? "O profissional"} confirmou ${
          srv?.name ?? "seu serviço"
        } para ${pet?.name ?? "seu pet"}.`,
        link_url: "/agenda",
      });

      return NextResponse.json({ status: "confirmed" });
    }

    if (action === "complete") {
      if (!isProvider || appt.status !== "confirmed") {
        return NextResponse.json(
          { error: "Apenas agendamentos confirmados podem ser concluídos." },
          { status: 400 }
        );
      }

      const { error } = await supabase
        .from("appointments")
        .update({ status: "completed" })
        .eq("id", id);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      await createAdminClient().from("notifications").insert({
        user_id: appt.tutor_id,
        title: "Atendimento concluído!",
        body: `O serviço ${srv?.name ?? ""} para ${
          pet?.name ?? "seu pet"
        } foi concluído em ${prov?.business_name ?? ""}.`,
        link_url: "/agenda",
      });

      return NextResponse.json({ status: "completed" });
    }

    // action === "cancel"
    if (!["pending_confirmation", "confirmed"].includes(appt.status)) {
      return NextResponse.json(
        { error: "Este agendamento não pode mais ser cancelado." },
        { status: 400 }
      );
    }

    // Consulta regras configuráveis de cancelamento (Regra de Ouro 2)
    const { data: settings } = await supabase
      .from("platform_settings")
      .select("free_cancellation_hours, late_cancellation_refund_percent")
      .eq("id", 1)
      .maybeSingle();

    const freeHours = Number(settings?.free_cancellation_hours ?? 24);
    const lateRefundPercent = Number(
      settings?.late_cancellation_refund_percent ?? 50
    );
    const hoursUntilStart =
      (new Date(appt.starts_at).getTime() - Date.now()) / (1000 * 60 * 60);

    const isFreeCancellation =
      isProvider || freeHours === 0 || hoursUntilStart >= freeHours;

    const refundNote = isFreeCancellation
      ? "Cancelamento gratuito (reembolso integral quando houver pagamento online)."
      : `Cancelamento fora do prazo de ${freeHours}h: aplica-se reembolso de ${lateRefundPercent}% conforme política da AXPET.`;

    const { error } = await supabase
      .from("appointments")
      .update({
        status: "cancelled",
        cancelled_by: user.id,
        cancellation_reason: reason.trim() || refundNote,
      })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const notifyUserId = isTutor ? prov?.user_id : appt.tutor_id;
    if (notifyUserId) {
      await createAdminClient().from("notifications").insert({
        user_id: notifyUserId,
        title: "Agendamento cancelado",
        body: `${srv?.name ?? "Serviço"} para ${pet?.name ?? "pet"} foi cancelado${
          reason.trim() ? `: ${reason.trim()}` : "."
        }`,
        link_url: isTutor ? "/painel/agenda" : "/agenda",
      });
    }

    return NextResponse.json({
      status: "cancelled",
      policyMessage: refundNote,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao atualizar agendamento." },
      { status: 500 }
    );
  }
}

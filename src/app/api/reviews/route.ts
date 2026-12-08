import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

const reviewSchema = z.object({
  kind: z.enum(["servico", "pedido"]),
  targetId: z.string().uuid("Referência inválida."),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Faça login para enviar sua avaliação." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { kind, targetId, rating, comment } = parsed.data;
    let providerId = "";
    let providerUserId = "";
    let appointmentId: string | null = null;
    let orderId: string | null = null;

    if (kind === "servico") {
      const { data: appt } = await supabase
        .from("appointments")
        .select("id, tutor_id, provider_id, status, providers(user_id)")
        .eq("id", targetId)
        .eq("tutor_id", user.id)
        .maybeSingle();

      if (!appt) {
        return NextResponse.json(
          { error: "Agendamento não encontrado na sua conta." },
          { status: 404 }
        );
      }
      if (appt.status !== "completed") {
        return NextResponse.json(
          { error: "Você só pode avaliar atendimentos já concluídos." },
          { status: 400 }
        );
      }

      const { data: exists } = await supabase
        .from("reviews")
        .select("id")
        .eq("appointment_id", appt.id)
        .maybeSingle();
      if (exists) {
        return NextResponse.json(
          { error: "Você já avaliou este atendimento." },
          { status: 409 }
        );
      }

      const prov = appt.providers as unknown as { user_id: string } | null;
      providerId = appt.provider_id;
      providerUserId = prov?.user_id ?? "";
      appointmentId = appt.id;
    } else {
      const { data: ord } = await supabase
        .from("orders")
        .select("id, tutor_id, provider_id, status, providers(user_id)")
        .eq("id", targetId)
        .eq("tutor_id", user.id)
        .maybeSingle();

      if (!ord) {
        return NextResponse.json(
          { error: "Pedido não encontrado na sua conta." },
          { status: 404 }
        );
      }
      if (ord.status !== "delivered") {
        return NextResponse.json(
          { error: "Você só pode avaliar pedidos já entregues." },
          { status: 400 }
        );
      }

      const { data: exists } = await supabase
        .from("reviews")
        .select("id")
        .eq("order_id", ord.id)
        .maybeSingle();
      if (exists) {
        return NextResponse.json(
          { error: "Você já avaliou este pedido." },
          { status: 409 }
        );
      }

      const prov = ord.providers as unknown as { user_id: string } | null;
      providerId = ord.provider_id;
      providerUserId = prov?.user_id ?? "";
      orderId = ord.id;
    }

    const { data: created, error: insErr } = await supabase
      .from("reviews")
      .insert({
        author_id: user.id,
        provider_id: providerId,
        appointment_id: appointmentId,
        order_id: orderId,
        rating,
        comment: comment.trim(),
      })
      .select("id, rating, comment, created_at")
      .single();

    if (insErr || !created) {
      return NextResponse.json(
        { error: "Erro ao salvar avaliação: " + (insErr?.message ?? "") },
        { status: 500 }
      );
    }

    // Recalcula média real do profissional/empresa no banco
    const serviceClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: allReviews } = await serviceClient
      .from("reviews")
      .select("rating")
      .eq("provider_id", providerId);

    const count = allReviews?.length ?? 1;
    const sum = (allReviews ?? []).reduce((acc, r) => acc + Number(r.rating), 0);
    const avg = Number((sum / count).toFixed(2));

    await serviceClient
      .from("providers")
      .update({ rating_avg: avg, rating_count: count })
      .eq("id", providerId);

    if (providerUserId) {
      await supabase.from("notifications").insert({
        user_id: providerUserId,
        title: `Nova avaliação de ${rating} estrela(s)!`,
        body: comment.trim()
          ? `"${comment.trim().slice(0, 120)}"`
          : "Um cliente avaliou seu atendimento na AXPET.",
        link_url: "/painel",
      });
    }

    return NextResponse.json({
      review: created,
      rating_avg: avg,
      rating_count: count,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao salvar avaliação." },
      { status: 500 }
    );
  }
}

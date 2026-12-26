import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { formatPetSizeLabel } from "@/lib/pet-sizes";

const createAppointmentSchema = z.object({
  provider_id: z.string().uuid("Profissional inválido."),
  service_id: z.string().uuid("Serviço inválido."),
  pet_id: z.string().uuid("Selecione um pet."),
  staff_id: z.string().nullable().optional(), // uuid | "any" | null
  starts_at: z.string().datetime("Data e horário inválidos."),
  notes: z.string().max(500).optional().default(""),
  share_health_card: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Faça login para concluir seu agendamento." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // 1. Confirma que o pet pertence ao tutor logado (principal ou co-tutor aceito)
    const [{ data: pet }, { data: coTutor }] = await Promise.all([
      supabase
        .from("pets")
        .select("id, name, tutor_id, size")
        .eq("id", input.pet_id)
        .maybeSingle(),
      supabase
        .from("pet_tutors")
        .select("id")
        .eq("pet_id", input.pet_id)
        .eq("tutor_id", user.id)
        .eq("status", "accepted")
        .maybeSingle(),
    ]);

    if (!pet || (pet.tutor_id !== user.id && !coTutor)) {
      return NextResponse.json(
        { error: "Pet não encontrado na sua conta." },
        { status: 403 }
      );
    }

    // 2. Busca serviço, categoria (comissão configurável), provider e regras da plataforma
    const [serviceRes, providerRes, settingsRes] = await Promise.all([
      supabase
        .from("services")
        .select("*, categories(commission_percent)")
        .eq("id", input.service_id)
        .eq("provider_id", input.provider_id)
        .maybeSingle(),
      supabase
        .from("providers")
        .select("id, user_id, business_name, approval_status")
        .eq("id", input.provider_id)
        .maybeSingle(),
      supabase
        .from("platform_settings")
        .select("provider_confirm_timeout_hours")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    if (!providerRes.data || providerRes.data.approval_status !== "approved") {
      return NextResponse.json(
        { error: "Profissional/empresa indisponível para agendamento." },
        { status: 400 }
      );
    }

    if (!serviceRes.data || !serviceRes.data.is_active) {
      return NextResponse.json(
        { error: "Serviço não encontrado ou pausado." },
        { status: 400 }
      );
    }

    const servicePetSize =
      (serviceRes.data.pet_size as string | null | undefined) || "all";
    if (servicePetSize !== "all" && pet.size && pet.size !== servicePetSize) {
      return NextResponse.json(
        {
          error: `Este serviço é exclusivo para ${formatPetSizeLabel(
            servicePetSize
          )}, mas ${pet.name} está cadastrado como ${formatPetSizeLabel(
            pet.size
          )}. Selecione o serviço compatível com o porte do seu pet.`,
        },
        { status: 400 }
      );
    }

    const startDate = new Date(input.starts_at);
    if (startDate.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Escolha um horário futuro para o agendamento." },
        { status: 400 }
      );
    }

    const durationMinutes = serviceRes.data.duration_minutes || 60;
    const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

    // 3. Resolve funcionário (específico ou primeiro disponível)
    let resolvedStaffId: string | null = null;
    if (input.staff_id && input.staff_id !== "any") {
      resolvedStaffId = input.staff_id;
    } else {
      const { data: activeStaff } = await supabase
        .from("provider_staff")
        .select("id")
        .eq("provider_id", input.provider_id)
        .eq("is_active", true);

      if (activeStaff && activeStaff.length > 0) {
        const { data: busyAppts } = await supabase
          .from("appointments")
          .select("slot_owner_id")
          .eq("provider_id", input.provider_id)
          .in("status", ["pending_confirmation", "confirmed"])
          .lt("starts_at", endDate.toISOString())
          .gt("ends_at", startDate.toISOString());

        const busySet = new Set((busyAppts ?? []).map((a) => a.slot_owner_id));
        const freeStaff = activeStaff.find((s) => !busySet.has(s.id));
        if (!freeStaff) {
          return NextResponse.json(
            {
              error:
                "Todos os profissionais da equipe já estão ocupados nesse horário. Escolha outro horário.",
            },
            { status: 409 }
          );
        }
        resolvedStaffId = freeStaff.id;
      }
    }

    const slotOwnerId = resolvedStaffId ?? input.provider_id;

    // 4. Calcula valores conforme comissão configurável da categoria (0 = sem comissão)
    const priceTotal = Number(serviceRes.data.price);
    const catMeta = serviceRes.data.categories as unknown as {
      commission_percent?: number;
    } | null;
    const commissionPercent = Number(catMeta?.commission_percent ?? 0);
    const commissionAmount =
      commissionPercent > 0
        ? Number(((priceTotal * commissionPercent) / 100).toFixed(2))
        : 0;
    const providerAmount = Number((priceTotal - commissionAmount).toFixed(2));

    // Prazo para confirmação do profissional (0 = sem prazo automático)
    const timeoutHours = Number(
      settingsRes.data?.provider_confirm_timeout_hours ?? 0
    );
    const confirmDeadlineAt =
      timeoutHours > 0
        ? new Date(Date.now() + timeoutHours * 3600 * 1000).toISOString()
        : null;

    // 5. Insere com trava anti-conflito no banco (appointments_no_overlap)
    const { data: created, error: insertErr } = await supabase
      .from("appointments")
      .insert({
        tutor_id: user.id,
        pet_id: pet.id,
        provider_id: input.provider_id,
        staff_id: resolvedStaffId,
        slot_owner_id: slotOwnerId,
        service_id: serviceRes.data.id,
        starts_at: startDate.toISOString(),
        ends_at: endDate.toISOString(),
        status: "pending_confirmation",
        price_total: priceTotal,
        commission_percent: commissionPercent,
        commission_amount: commissionAmount,
        provider_amount: providerAmount,
        payment_status: "unpaid",
        notes: input.notes.trim(),
        share_health_card: input.share_health_card,
        confirm_deadline_at: confirmDeadlineAt,
      })
      .select("id, starts_at, ends_at, status")
      .single();

    if (insertErr) {
      if (
        insertErr.code === "23P01" ||
        insertErr.message.includes("appointments_no_overlap")
      ) {
        return NextResponse.json(
          {
            error:
              "Este horário acabou de ser ocupado. Por favor, escolha outro horário disponível.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Erro ao criar agendamento: " + insertErr.message },
        { status: 500 }
      );
    }

    // 6. Cria notificações reais para o Profissional e para o Tutor
    const dateLabel = startDate.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Sao_Paulo",
    });

    const adminClient = createAdminClient();
    await adminClient.from("notifications").insert([
      {
        user_id: providerRes.data.user_id,
        title: "Novo agendamento recebido!",
        body: `${serviceRes.data.name} para o pet ${pet.name} em ${dateLabel}. Confirme na sua agenda.`,
        link_url: "/painel/agenda",
      },
      {
        user_id: user.id,
        title: "Agendamento solicitado!",
        body: `${serviceRes.data.name} em ${providerRes.data.business_name} para ${pet.name} (${dateLabel}). Aguardando confirmação.`,
        link_url: "/agenda",
      },
    ]);

    return NextResponse.json({ appointment: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao registrar agendamento." },
      { status: 500 }
    );
  }
}

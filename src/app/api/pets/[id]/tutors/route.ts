import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const inviteSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: petId } = await params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Você precisa estar logado." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "E-mail inválido." },
        { status: 400 }
      );
    }

    const targetEmail = parsed.data.email.trim().toLowerCase();
    const admin = createAdminClient();

    // 1. Confirma que quem convida é o Tutor Principal do pet
    const { data: pet } = await admin
      .from("pets")
      .select("id, name, tutor_id")
      .eq("id", petId)
      .maybeSingle();

    if (!pet || pet.tutor_id !== user.id) {
      return NextResponse.json(
        { error: "Apenas o tutor principal pode convidar co-tutores." },
        { status: 403 }
      );
    }

    // 2. Checa limite configurável em platform_settings (0 = ilimitado)
    const [{ data: settings }, { count: activeCount }] = await Promise.all([
      admin
        .from("platform_settings")
        .select("max_pet_cotutors")
        .eq("id", 1)
        .maybeSingle(),
      admin
        .from("pet_tutors")
        .select("id", { count: "exact", head: true })
        .eq("pet_id", petId)
        .in("status", ["pending", "accepted"]),
    ]);

    const maxCotutors = Number(settings?.max_pet_cotutors ?? 3);
    if (maxCotutors > 0 && (activeCount ?? 0) >= maxCotutors) {
      return NextResponse.json(
        {
          error: `Limite máximo de ${maxCotutors} co-tutores atingido para este pet.`,
        },
        { status: 400 }
      );
    }

    // 3. Busca perfil do tutor convidado pelo e-mail
    const { data: invitedProfile } = await admin
      .from("profiles")
      .select("id, full_name, email")
      .ilike("email", targetEmail)
      .maybeSingle();

    if (!invitedProfile) {
      return NextResponse.json(
        {
          error:
            "Nenhum tutor encontrado com este e-mail. Peça para a pessoa criar a conta dela na AXPET primeiro.",
        },
        { status: 404 }
      );
    }

    if (invitedProfile.id === user.id) {
      return NextResponse.json(
        { error: "Você já é o tutor principal deste pet." },
        { status: 400 }
      );
    }

    // 4. Verifica se já existe vínculo/convite
    const { data: existing } = await admin
      .from("pet_tutors")
      .select("id, status")
      .eq("pet_id", petId)
      .eq("tutor_id", invitedProfile.id)
      .maybeSingle();

    let inviteId: string;
    if (existing) {
      if (existing.status === "accepted") {
        return NextResponse.json(
          { error: "Este tutor já é co-tutor deste pet." },
          { status: 409 }
        );
      }
      if (existing.status === "pending") {
        return NextResponse.json(
          { error: "Já existe um convite pendente para este tutor." },
          { status: 409 }
        );
      }
      // Reconvida se havia sido recusado antes
      const { data: updated, error: updErr } = await admin
        .from("pet_tutors")
        .update({
          status: "pending",
          invited_by: user.id,
          responded_at: null,
        })
        .eq("id", existing.id)
        .select("id")
        .single();
      if (updErr || !updated) {
        return NextResponse.json(
          { error: "Erro ao reenviar convite." },
          { status: 500 }
        );
      }
      inviteId = updated.id;
    } else {
      const { data: created, error: insErr } = await admin
        .from("pet_tutors")
        .insert({
          pet_id: petId,
          tutor_id: invitedProfile.id,
          invited_by: user.id,
          status: "pending",
        })
        .select("id")
        .single();

      if (insErr || !created) {
        return NextResponse.json(
          { error: "Erro ao criar convite: " + (insErr?.message ?? "") },
          { status: 500 }
        );
      }
      inviteId = created.id;
    }

    // 5. Envia notificação no sininho do tutor convidado
    const { data: inviterProfile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    await admin.from("notifications").insert({
      user_id: invitedProfile.id,
      title: `Convite de co-tutor para ${pet.name}!`,
      body: `${
        inviterProfile?.full_name || "Um tutor"
      } convidou você para compartilhar o perfil, rede social e carteirinha de ${
        pet.name
      }.`,
      link_url: "/perfil/pets",
    });

    return NextResponse.json(
      {
        invite: {
          id: inviteId,
          tutor_id: invitedProfile.id,
          full_name: invitedProfile.full_name || invitedProfile.email,
          email: invitedProfile.email,
          status: "pending",
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao enviar convite de co-tutor." },
      { status: 500 }
    );
  }
}

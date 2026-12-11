import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const respondSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; inviteId: string }> }
) {
  try {
    const { id: petId, inviteId } = await params;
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
    const parsed = respondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: invite } = await admin
      .from("pet_tutors")
      .select("id, pet_id, tutor_id, invited_by, status")
      .eq("id", inviteId)
      .eq("pet_id", petId)
      .maybeSingle();

    if (!invite || invite.tutor_id !== user.id) {
      return NextResponse.json(
        { error: "Convite não encontrado na sua conta." },
        { status: 404 }
      );
    }

    const nextStatus = parsed.data.action === "accept" ? "accepted" : "declined";
    const { error: updErr } = await admin
      .from("pet_tutors")
      .update({
        status: nextStatus,
        responded_at: new Date().toISOString(),
      })
      .eq("id", inviteId);

    if (updErr) {
      return NextResponse.json(
        { error: "Erro ao responder convite: " + updErr.message },
        { status: 500 }
      );
    }

    // Notifica o Tutor Principal
    const [{ data: pet }, { data: me }] = await Promise.all([
      admin.from("pets").select("name, tutor_id").eq("id", petId).maybeSingle(),
      admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    ]);

    if (pet?.tutor_id) {
      await admin.from("notifications").insert({
        user_id: pet.tutor_id,
        title:
          nextStatus === "accepted"
            ? `Novo co-tutor de ${pet.name}!`
            : `Convite de co-tutor recusado`,
        body:
          nextStatus === "accepted"
            ? `${
                me?.full_name || "O tutor convidado"
              } aceitou compartilhar o perfil e cuidados de ${pet.name}.`
            : `${
                me?.full_name || "O tutor convidado"
              } recusou o convite de co-tutoria de ${pet.name}.`,
        link_url: `/perfil/pets/${petId}/editar`,
      });
    }

    return NextResponse.json({ status: nextStatus });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao responder convite." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; inviteId: string }> }
) {
  try {
    const { id: petId, inviteId } = await params;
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

    const admin = createAdminClient();
    const [{ data: pet }, { data: invite }] = await Promise.all([
      admin.from("pets").select("tutor_id").eq("id", petId).maybeSingle(),
      admin
        .from("pet_tutors")
        .select("id, tutor_id")
        .eq("id", inviteId)
        .eq("pet_id", petId)
        .maybeSingle(),
    ]);

    if (!invite) {
      return NextResponse.json(
        { error: "Vínculo não encontrado." },
        { status: 404 }
      );
    }

    const isOwner = pet?.tutor_id === user.id;
    const isSelfCoTutor = invite.tutor_id === user.id;
    if (!isOwner && !isSelfCoTutor) {
      return NextResponse.json(
        { error: "Sem permissão para remover este vínculo." },
        { status: 403 }
      );
    }

    const { error: delErr } = await admin
      .from("pet_tutors")
      .delete()
      .eq("id", inviteId);

    if (delErr) {
      return NextResponse.json(
        { error: "Erro ao remover co-tutor: " + delErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao remover co-tutor." },
      { status: 500 }
    );
  }
}

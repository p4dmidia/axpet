import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; recordId: string }> }
) {
  try {
    const { id: petId, recordId } = await params;
    const supabase = await createClient();

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: "Você precisa estar logado para acessar este anexo." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const { data: record } = await admin
      .from("pet_health_records")
      .select("id, pet_id, attachment_url, added_by_user_id")
      .eq("id", recordId)
      .eq("pet_id", petId)
      .maybeSingle();

    if (!record || !record.attachment_url) {
      return NextResponse.json(
        { error: "Anexo não encontrado." },
        { status: 404 }
      );
    }

    const { data: pet } = await admin
      .from("pets")
      .select("id, tutor_id")
      .eq("id", petId)
      .maybeSingle();

    if (!pet) {
      return NextResponse.json({ error: "Pet não encontrado." }, { status: 404 });
    }

    let allowed =
      pet.tutor_id === user.id || record.added_by_user_id === user.id;

    if (!allowed) {
      const { data: coTutor } = await admin
        .from("pet_tutors")
        .select("id")
        .eq("pet_id", petId)
        .eq("tutor_id", user.id)
        .eq("status", "accepted")
        .maybeSingle();
      if (coTutor) {
        allowed = true;
      }
    }

    if (!allowed) {
      const { data: prof } = await admin
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .maybeSingle();
      if (prof?.is_admin) {
        allowed = true;
      }
    }

    if (!allowed) {
      const { data: provider } = await admin
        .from("providers")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (provider) {
        const { data: appt } = await admin
          .from("appointments")
          .select("id")
          .eq("pet_id", petId)
          .eq("provider_id", provider.id)
          .eq("share_health_card", true)
          .in("status", ["pending_confirmation", "confirmed", "completed"])
          .limit(1)
          .maybeSingle();

        if (appt) {
          allowed = true;
        }
      }
    }

    if (!allowed) {
      return NextResponse.json(
        { error: "Sem permissão para visualizar este documento." },
        { status: 403 }
      );
    }

    // Se já for uma URL pública completa (legado), devolve direto
    if (record.attachment_url.startsWith("http")) {
      return NextResponse.json({ url: record.attachment_url });
    }

    const { data: signed, error: signErr } = await admin.storage
      .from("pet-docs")
      .createSignedUrl(record.attachment_url, 300);

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json(
        { error: "Não foi possível gerar o link do anexo." },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: signed.signedUrl });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao carregar anexo do prontuário." },
      { status: 500 }
    );
  }
}

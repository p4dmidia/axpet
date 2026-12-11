import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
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

    const [{ data: profile }, { data: provider }] = await Promise.all([
      supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("providers")
        .select("id, user_id, cnpj_card_path")
        .eq("id", id)
        .maybeSingle(),
    ]);

    if (!provider || !provider.cnpj_card_path) {
      return NextResponse.json(
        { error: "Cartão CNPJ não encontrado." },
        { status: 404 }
      );
    }

    const canAccess =
      provider.user_id === user.id || Boolean(profile?.is_admin);
    if (!canAccess) {
      return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
    }

    const adminClient = createAdminClient();
    const { data: signed, error } = await adminClient.storage
      .from("provider-docs")
      .createSignedUrl(provider.cnpj_card_path, 300);

    if (error || !signed?.signedUrl) {
      return NextResponse.json(
        { error: "Não foi possível gerar o link do documento." },
        { status: 500 }
      );
    }

    return NextResponse.redirect(signed.signedUrl);
  } catch {
    return NextResponse.json(
      { error: "Erro ao abrir Cartão CNPJ." },
      { status: 500 }
    );
  }
}

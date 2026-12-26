import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const replySchema = z.object({
  reply: z.string().min(2, "Escreva uma resposta.").max(800),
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
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Resposta inválida." },
        { status: 400 }
      );
    }

    const { data: review } = await supabase
      .from("reviews")
      .select("id, author_id, provider_id, providers(user_id, business_name, slug)")
      .eq("id", id)
      .maybeSingle();

    if (!review) {
      return NextResponse.json(
        { error: "Avaliação não encontrada." },
        { status: 404 }
      );
    }

    const prov = review.providers as unknown as {
      user_id: string;
      business_name: string;
      slug: string;
    } | null;

    if (prov?.user_id !== user.id) {
      return NextResponse.json(
        { error: "Somente o profissional avaliado pode responder." },
        { status: 403 }
      );
    }

    const repliedAt = new Date().toISOString();
    const { error: updErr } = await supabase
      .from("reviews")
      .update({
        provider_reply: parsed.data.reply.trim(),
        replied_at: repliedAt,
      })
      .eq("id", id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    await createAdminClient().from("notifications").insert({
      user_id: review.author_id,
      title: `${prov?.business_name ?? "O profissional"} respondeu sua avaliação!`,
      body: parsed.data.reply.trim().slice(0, 140),
      link_url: prov?.slug ? `/profissional/${prov.slug}` : "/agenda",
    });

    return NextResponse.json({
      provider_reply: parsed.data.reply.trim(),
      replied_at: repliedAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao salvar resposta." },
      { status: 500 }
    );
  }
}

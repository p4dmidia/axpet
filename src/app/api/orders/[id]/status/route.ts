import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { ORDER_STATUS_META } from "@/lib/order-labels";

const statusSchema = z.object({
  status: z.enum(["preparing", "ready_or_shipped", "delivered", "cancelled"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
      return NextResponse.json({ error: "Status inválido." }, { status: 400 });
    }

    const admin = createAdminClient();
    const [{ data: order }, { data: profile }] = await Promise.all([
      admin
        .from("orders")
        .select("id, tutor_id, provider_id, status, payment_status, delivery_method")
        .eq("id", id)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (!order) {
      return NextResponse.json(
        { error: "Pedido não encontrado." },
        { status: 404 }
      );
    }

    const { data: provider } = await admin
      .from("providers")
      .select("id, user_id")
      .eq("id", order.provider_id)
      .maybeSingle();

    const isOwnerProvider = provider?.user_id === user.id;
    const isAdmin = Boolean(profile?.is_admin);
    if (!isOwnerProvider && !isAdmin) {
      return NextResponse.json(
        { error: "Sem permissão para alterar este pedido." },
        { status: 403 }
      );
    }

    const nextStatus = parsed.data.status;
    if (nextStatus === "delivered" && order.payment_status !== "paid") {
      return NextResponse.json(
        {
          error:
            "Só é possível marcar o pedido como entregue após a confirmação do pagamento.",
        },
        { status: 400 }
      );
    }

    const { error: updErr } = await admin
      .from("orders")
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    if (updErr) {
      return NextResponse.json(
        { error: "Erro ao atualizar pedido: " + updErr.message },
        { status: 500 }
      );
    }

    const label = ORDER_STATUS_META[nextStatus]?.label ?? nextStatus;
    await admin.from("notifications").insert({
      user_id: order.tutor_id,
      title: `Pedido atualizado: ${label}`,
      body: `Seu pedido na loja AXPET agora está com status "${label}".`,
      link_url: "/pedidos",
    });

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao atualizar status do pedido." },
      { status: 500 }
    );
  }
}

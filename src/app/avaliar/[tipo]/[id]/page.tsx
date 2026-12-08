import { notFound, redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ReviewForm } from "@/components/reviews/ReviewForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Avaliar — AXPET",
};

export default async function AvaliarPage({
  params,
}: {
  params: Promise<{ tipo: string; id: string }>;
}) {
  const { tipo, id } = await params;
  if (tipo !== "servico" && tipo !== "pedido") {
    notFound();
  }

  const user = await getCurrentUserContext();
  if (!user) {
    redirect(`/entrar?next=/avaliar/${tipo}/${id}`);
  }

  const supabase = await createClient();

  if (tipo === "servico") {
    const { data: appt } = await supabase
      .from("appointments")
      .select("id, status, providers(business_name, slug), services(name), pets(name)")
      .eq("id", id)
      .eq("tutor_id", user.userId)
      .maybeSingle();

    if (!appt || appt.status !== "completed") {
      notFound();
    }

    const prov = appt.providers as unknown as {
      business_name: string;
      slug: string;
    } | null;
    const srv = appt.services as unknown as { name: string } | null;
    const pet = appt.pets as unknown as { name: string } | null;

    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ReviewForm
          kind="servico"
          targetId={appt.id}
          providerName={prov?.business_name ?? "Profissional"}
          providerSlug={prov?.slug ?? ""}
          itemLabel={`${srv?.name ?? "Serviço"} para ${pet?.name ?? "seu pet"}`}
        />
      </div>
    );
  }

  const { data: ord } = await supabase
    .from("orders")
    .select("id, status, providers(business_name, slug)")
    .eq("id", id)
    .eq("tutor_id", user.userId)
    .maybeSingle();

  if (!ord || ord.status !== "delivered") {
    notFound();
  }

  const prov = ord.providers as unknown as {
    business_name: string;
    slug: string;
  } | null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <ReviewForm
        kind="pedido"
        targetId={ord.id}
        providerName={prov?.business_name ?? "Loja"}
        providerSlug={prov?.slug ?? ""}
        itemLabel="Pedido entregue da Loja AXPET"
      />
    </div>
  );
}

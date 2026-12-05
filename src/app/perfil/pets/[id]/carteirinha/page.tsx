import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  HealthCardManager,
  type HealthRecordItem,
} from "@/components/pets/HealthCardManager";

export const metadata = {
  title: "Carteirinha de Saúde do Pet — AXPET",
};

export default async function CarteirinhaPetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect(`/entrar?next=/perfil/pets/${id}/carteirinha`);
  }

  const supabase = await createClient();
  const { data: pet } = await supabase
    .from("pets")
    .select("id, name, tutor_id")
    .eq("id", id)
    .eq("tutor_id", currentUser.userId)
    .maybeSingle();

  if (!pet) {
    notFound();
  }

  const { data: records } = await supabase
    .from("pet_health_records")
    .select(
      "id, record_type, title, details, value_numeric, record_date, next_due_date"
    )
    .eq("pet_id", pet.id)
    .order("record_date", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/perfil/pets"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para Meus Pets
          </Link>
          <h1 className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            Carteirinha de {pet.name}
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#22A861]">
            <Lock className="h-3.5 w-3.5" />
            Área privada — somente você vê estes dados (ou o profissional que
            você autorizar no agendamento).
          </p>
        </div>

        <Link
          href={`/pet/${pet.id}`}
          className="inline-flex h-10 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
        >
          Ver página pública de {pet.name}
        </Link>
      </div>

      <HealthCardManager
        petId={pet.id}
        petName={pet.name}
        initialRecords={(records as HealthRecordItem[] | null) ?? []}
      />
    </div>
  );
}

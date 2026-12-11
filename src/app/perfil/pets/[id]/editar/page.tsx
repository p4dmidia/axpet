import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PetForm } from "@/components/pets/PetForm";

export const metadata = {
  title: "Editar Pet — AXPET",
};

export default async function EditarPetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect(`/entrar?next=/perfil/pets/${id}/editar`);
  }

  const supabase = await createClient();
  const { data: pet } = await supabase
    .from("pets")
    .select(
      "id, tutor_id, name, species, breed, birth_date, age_label, size, sex, bio, health_notes, avatar_url, cover_url"
    )
    .eq("id", id)
    .eq("tutor_id", currentUser.userId)
    .maybeSingle();

  if (!pet) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href="/perfil/pets"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para Meus Pets
      </Link>

      <div className="card-axpet mt-4 p-6 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Editar {pet.name}
        </h1>
        <p className="mt-1 mb-6 text-sm text-[#6E6A78]">
          Atualize as fotos e informações do perfil público do seu pet.
        </p>

        <PetForm
          userId={currentUser.userId}
          initialData={{
            id: pet.id,
            name: pet.name,
            species: pet.species as "dog" | "cat" | "other",
            breed: pet.breed ?? "",
            birth_date: pet.birth_date ?? "",
            age_label: pet.age_label ?? "",
            size: pet.size as "small" | "medium" | "large" | "giant",
            sex: pet.sex as "male" | "female",
            bio: pet.bio ?? "",
            health_notes: pet.health_notes ?? "",
            avatar_url: pet.avatar_url,
            cover_url: pet.cover_url,
          }}
        />
      </div>
    </div>
  );
}

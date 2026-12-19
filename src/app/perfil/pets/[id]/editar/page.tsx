import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { checkPetGuardianAccess } from "@/lib/pet-guardians";
import { PetForm } from "@/components/pets/PetForm";
import {
  PetCoTutorsManager,
  type CoTutorItem,
} from "@/components/pets/PetCoTutorsManager";

export const dynamic = "force-dynamic";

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

  const access = await checkPetGuardianAccess(id, currentUser.userId);
  if (!access.isGuardian) {
    notFound();
  }

  const supabase = await createClient();
  const adminClient = createAdminClient();
  const [{ data: pet }, { data: coTutorRows }] = await Promise.all([
    supabase
      .from("pets")
      .select(
        "id, tutor_id, name, species, breed, birth_date, age_label, size, sex, bio, health_notes, avatar_url, cover_url, profiles!pets_tutor_id_fkey(full_name)"
      )
      .eq("id", id)
      .maybeSingle(),
    adminClient
      .from("pet_tutors")
      .select(
        "id, tutor_id, status, profiles!pet_tutors_tutor_id_fkey(full_name, email)"
      )
      .eq("pet_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!pet) {
    notFound();
  }

  const primaryProfile = pet.profiles as unknown as {
    full_name: string;
  } | null;

  const coTutors: CoTutorItem[] = (coTutorRows ?? []).map((row) => {
    const prof = row.profiles as unknown as {
      full_name: string;
      email: string;
    } | null;
    return {
      id: row.id,
      tutor_id: row.tutor_id,
      full_name: prof?.full_name || prof?.email || "Tutor AXPET",
      email: prof?.email || "",
      status: row.status as CoTutorItem["status"],
    };
  });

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
          Atualize as fotos, informações do perfil público e observações para
          especialistas.
        </p>

        <PetForm
          userId={currentUser.userId}
          canDelete={access.isPrimaryOwner}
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

      <PetCoTutorsManager
        petId={pet.id}
        petName={pet.name}
        primaryTutorName={primaryProfile?.full_name || "Tutor Principal"}
        isPrimaryOwner={access.isPrimaryOwner}
        currentUserId={currentUser.userId}
        initialCoTutors={coTutors}
      />
    </div>
  );
}

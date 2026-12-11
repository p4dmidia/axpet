import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  Camera,
  HeartPulse,
  PawPrint,
  Pencil,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import {
  formatDateBR,
  SEX_LABELS,
  SIZE_LABELS,
  SPECIES_LABELS,
} from "@/lib/pet-labels";

export const dynamic = "force-dynamic";

export default async function PetPublicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: pet }, currentUser] = await Promise.all([
    supabase
      .from("pets")
      .select(
        "id, tutor_id, name, species, breed, birth_date, age_label, size, sex, bio, avatar_url, cover_url, followers_count, created_at"
      )
      .eq("id", id)
      .maybeSingle(),
    getCurrentUserContext(),
  ]);

  if (!pet) {
    notFound();
  }

  const [{ data: tutor }, { data: coTutorRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", pet.tutor_id)
      .maybeSingle(),
    supabase
      .from("pet_tutors")
      .select("tutor_id, profiles!pet_tutors_tutor_id_fkey(full_name)")
      .eq("pet_id", pet.id)
      .eq("status", "accepted"),
  ]);

  const coTutorIds = new Set(
    (coTutorRows ?? []).map((r) => r.tutor_id as string)
  );
  const coTutorNames = (coTutorRows ?? [])
    .map((r) => {
      const p = r.profiles as unknown as { full_name: string } | null;
      return p?.full_name;
    })
    .filter((n): n is string => Boolean(n));

  const allTutorNames = [
    tutor?.full_name || "Tutor AXPET",
    ...coTutorNames,
  ];
  const isOwner =
    Boolean(currentUser) &&
    (currentUser?.userId === pet.tutor_id ||
      coTutorIds.has(currentUser?.userId ?? ""));

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-8">
      {/* Cartão principal estilo rede social */}
      <section className="card-axpet overflow-hidden">
        {/* Capa */}
        <div className="bg-brand-purple-gradient relative z-0 h-40 sm:h-56">
          {pet.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pet.cover_url}
              alt={`Capa de ${pet.name}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center opacity-20">
              <PawPrint className="h-20 w-20 text-white" />
            </div>
          )}
        </div>

        {/* Informações abaixo da capa */}
        <div className="relative z-10 px-6 pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="story-ring shrink-0 rounded-full p-1 shadow-md">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#EFE6F7] sm:h-28 sm:w-28">
                  {pet.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pet.avatar_url}
                      alt={pet.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PawPrint className="h-10 w-10 text-[#FF7A00]" />
                  )}
                </div>
              </div>

              <div className="pb-1">
                <h1 className="font-display text-3xl leading-none font-extrabold text-[#5B1A7E]">
                  {pet.name}
                </h1>
                <p className="mt-1 text-sm font-bold text-[#6E6A78]">
                  {SPECIES_LABELS[pet.species] ?? pet.species}
                  {pet.breed ? ` • ${pet.breed}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {isOwner ? (
                <>
                  <Link
                    href={`/perfil/pets/${pet.id}/carteirinha`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#22A861] px-4 text-xs font-bold text-white hover:bg-[#1c8f52]"
                  >
                    <HeartPulse className="h-4 w-4" />
                    Carteirinha privada
                  </Link>
                  <Link
                    href={`/perfil/pets/${pet.id}/editar`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                    Editar perfil
                  </Link>
                </>
              ) : (
                <Link
                  href="/servicos"
                  className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold text-white"
                >
                  Conhecer serviços AXPET
                </Link>
              )}
            </div>
          </div>

          {/* Selos e estatísticas */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E]">
              Porte {SIZE_LABELS[pet.size] ?? pet.size}
            </span>
            <span className="rounded-full bg-[#FFF3E0] px-3 py-1 text-xs font-bold text-[#FF7A00]">
              {SEX_LABELS[pet.sex] ?? pet.sex}
            </span>
            {pet.age_label && (
              <span className="rounded-full bg-[#FBF8FD] border border-[#5B1A7E]/15 px-3 py-1 text-xs font-bold text-[#3D0F57]">
                {pet.age_label}
              </span>
            )}
            {pet.birth_date && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF8FD] border border-[#5B1A7E]/15 px-3 py-1 text-xs font-semibold text-[#6E6A78]">
                <Calendar className="h-3.5 w-3.5 text-[#FF7A00]" />
                Nascimento: {formatDateBR(pet.birth_date)}
              </span>
            )}
          </div>

          {pet.bio && (
            <p className="mt-4 text-sm leading-relaxed text-[#2B2B33]">
              {pet.bio}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-[#5B1A7E]/10 pt-4 text-sm">
            <div>
              <span className="font-display text-lg font-extrabold text-[#5B1A7E]">
                {pet.followers_count ?? 0}
              </span>{" "}
              <span className="text-[#6E6A78]">seguidores</span>
            </div>
            <div>
              <span className="font-display text-lg font-extrabold text-[#5B1A7E]">
                0
              </span>{" "}
              <span className="text-[#6E6A78]">postagens</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#6E6A78]">
              <User className="h-4 w-4 text-[#FF7A00]" />
              {allTutorNames.length > 1 ? "Tutores: " : "Tutor: "}
              {allTutorNames.join(" e ")}
            </div>
          </div>
        </div>
      </section>

      {/* Galeria de postagens do pet (será alimentada pela Etapa 10 - Rede Social) */}
      <section className="card-axpet p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE6F7] text-[#FF7A00]">
          <Camera className="h-7 w-7" />
        </span>
        <h2 className="font-display mt-3 text-xl font-extrabold text-[#5B1A7E]">
          Postagens de {pet.name}
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#6E6A78]">
          Nenhuma foto ou vídeo publicado ainda. As postagens feitas no feed em
          nome de {pet.name} aparecerão aqui.
        </p>
      </section>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  HeartPulse,
  PawPrint,
  Pencil,
  Plus,
} from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SEX_LABELS, SIZE_LABELS, SPECIES_LABELS } from "@/lib/pet-labels";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meus Pets — AXPET",
};

export default async function MeusPetsPage() {
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect("/entrar?next=/perfil/pets");
  }

  const supabase = await createClient();
  const { data: pets } = await supabase
    .from("pets")
    .select(
      "id, name, species, breed, age_label, size, sex, bio, avatar_url, followers_count"
    )
    .eq("tutor_id", currentUser.userId)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/perfil"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao meu perfil
          </Link>
          <h1 className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            Meus Pets
          </h1>
          <p className="text-sm text-[#6E6A78]">
            Gerencie o perfil público e a carteirinha privada de saúde dos seus
            pets.
          </p>
        </div>

        <Link
          href="/perfil/pets/novo"
          className="bg-brand-orange-gradient inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(255,122,0,0.45)]"
        >
          <Plus className="h-4 w-4" />
          Cadastrar novo pet
        </Link>
      </div>

      {!pets || pets.length === 0 ? (
        <div className="card-axpet p-10 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EFE6F7] text-[#FF7A00]">
            <PawPrint className="h-8 w-8" />
          </span>
          <h2 className="font-display mt-4 text-2xl font-extrabold text-[#5B1A7E]">
            Nenhum pet cadastrado ainda
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#6E6A78]">
            Cadastre seu melhor amigo para criar a página dele na rede social,
            manter a carteirinha de vacinas em dia e agendar serviços.
          </p>
          <Link
            href="/perfil/pets/novo"
            className="bg-brand-orange-gradient mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Cadastrar meu primeiro pet
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {pets.map((pet) => (
            <div key={pet.id} className="card-axpet flex flex-col justify-between p-5">
              <div className="flex items-start gap-4">
                <div className="story-ring shrink-0 rounded-full p-0.5">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                    {pet.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pet.avatar_url}
                        alt={pet.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <PawPrint className="h-7 w-7 text-[#FF7A00]" />
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display truncate text-2xl font-extrabold text-[#5B1A7E]">
                    {pet.name}
                  </h2>
                  <p className="text-xs font-bold text-[#6E6A78]">
                    {SPECIES_LABELS[pet.species] ?? pet.species}
                    {pet.breed ? ` • ${pet.breed}` : ""}
                    {pet.age_label ? ` • ${pet.age_label}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                      Porte {SIZE_LABELS[pet.size] ?? pet.size}
                    </span>
                    <span className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[11px] font-bold text-[#FF7A00]">
                      {SEX_LABELS[pet.sex] ?? pet.sex}
                    </span>
                  </div>
                  {pet.bio && (
                    <p className="mt-2 line-clamp-2 text-xs text-[#6E6A78]">
                      {pet.bio}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#5B1A7E]/10 pt-4">
                <Link
                  href={`/pet/${pet.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Página pública
                </Link>
                <Link
                  href={`/perfil/pets/${pet.id}/carteirinha`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#22A861]/15 px-3.5 text-xs font-bold text-[#22A861] hover:bg-[#22A861] hover:text-white"
                >
                  <HeartPulse className="h-3.5 w-3.5" />
                  Carteirinha
                </Link>
                <Link
                  href={`/perfil/pets/${pet.id}/editar`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#5B1A7E]/20 px-3.5 text-xs font-bold text-[#3D0F57] hover:bg-[#FBF8FD]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

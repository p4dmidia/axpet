import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { PetForm } from "@/components/pets/PetForm";

export const metadata = {
  title: "Cadastrar Pet — AXPET",
};

export default async function NovoPetPage() {
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect("/entrar?next=/perfil/pets/novo");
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
          Cadastrar novo pet
        </h1>
        <p className="mt-1 mb-6 text-sm text-[#6E6A78]">
          Crie a página pública do seu pet na AXPET. Depois você poderá preencher
          a carteirinha privada de vacinas e saúde.
        </p>

        <PetForm userId={currentUser.userId} />
      </div>
    </div>
  );
}

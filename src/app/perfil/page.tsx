import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  PawPrint,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProfileEditor } from "@/components/profile/ProfileEditor";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meu Perfil — AXPET",
};

const APPROVAL_BADGE = {
  approved: {
    label: "Cadastro aprovado",
    className: "bg-[#22A861]/15 text-[#22A861]",
    icon: CheckCircle2,
  },
  pending: {
    label: "Aguardando aprovação do Admin",
    className: "bg-[#FFB800]/20 text-[#9A6B00]",
    icon: Clock,
  },
  rejected: {
    label: "Cadastro recusado",
    className: "bg-[#E5484D]/15 text-[#E5484D]",
    icon: XCircle,
  },
  suspended: {
    label: "Conta suspensa",
    className: "bg-[#E5484D]/15 text-[#E5484D]",
    icon: XCircle,
  },
};

export default async function PerfilPage() {
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect("/entrar?next=/perfil");
  }

  const supabase = await createClient();
  const { count: petsCount } = await supabase
    .from("pets")
    .select("id", { count: "exact", head: true })
    .eq("tutor_id", currentUser.userId);

  const { profile, provider } = currentUser;
  const initials = (profile.full_name || profile.email || "AX")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const approvalInfo = provider ? APPROVAL_BADGE[provider.approval_status] : null;
  const ApprovalIcon = approvalInfo?.icon;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      {/* Cabeçalho do perfil */}
      <section className="card-axpet flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="story-ring rounded-full p-0.5">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EFE6F7] font-display text-2xl font-extrabold text-[#5B1A7E]">
              {initials}
            </div>
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#5B1A7E] sm:text-3xl">
              {profile.full_name || "Tutor AXPET"}
            </h1>
            <p className="text-sm text-[#6E6A78]">{profile.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.is_tutor && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-0.5 text-xs font-bold text-[#5B1A7E]">
                  <PawPrint className="h-3.5 w-3.5 text-[#FF7A00]" />
                  Tutor ({petsCount ?? 0} {petsCount === 1 ? "pet" : "pets"})
                </span>
              )}
              {provider && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E0] px-3 py-0.5 text-xs font-bold text-[#FF7A00]">
                  {provider.type === "company" ? (
                    <Building2 className="h-3.5 w-3.5" />
                  ) : (
                    <Briefcase className="h-3.5 w-3.5" />
                  )}
                  {provider.type === "company" ? "Empresa" : "Profissional"}:{" "}
                  {provider.business_name}
                </span>
              )}
              {profile.is_admin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#5B1A7E] px-3 py-0.5 text-xs font-bold text-white">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FFB800]" />
                  Admin AXPET
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/perfil/pets"
            className="bg-brand-orange-gradient inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-bold text-white"
          >
            <PawPrint className="h-4 w-4" />
            Meus Pets
          </Link>
          {provider && (
            <Link
              href="/painel"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#5B1A7E] px-5 text-sm font-bold text-white hover:bg-[#3D0F57]"
            >
              Painel Profissional
            </Link>
          )}
          {profile.is_admin && (
            <Link
              href="/admin"
              className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-[#5B1A7E] px-5 text-sm font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
            >
              Painel Admin
            </Link>
          )}
        </div>
      </section>

      {/* Status do perfil profissional ou convite híbrido */}
      {provider && approvalInfo && ApprovalIcon ? (
        <section className="card-axpet flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${approvalInfo.className}`}
            >
              <ApprovalIcon className="h-4 w-4" />
              {approvalInfo.label}
            </span>
            <p className="mt-2 text-sm text-[#6E6A78]">
              Página:{" "}
              <strong className="text-[#5B1A7E]">
                /profissional/{provider.slug}
              </strong>
              {provider.rejection_reason
                ? ` — Motivo: ${provider.rejection_reason}`
                : ""}
            </p>
          </div>
          {provider.approval_status === "approved" && (
            <Link
              href={`/profissional/${provider.slug}`}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-sm font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
            >
              Ver minha página pública
            </Link>
          )}
        </section>
      ) : (
        <section className="card-axpet flex flex-col items-start justify-between gap-4 border-2 border-dashed border-[#5B1A7E]/20 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
              Você também trabalha com pets?
            </h2>
            <p className="text-sm text-[#6E6A78]">
              Ative seu perfil de Profissional Autônomo ou Empresa na mesma
              conta, sem perder seus pets cadastrados.
            </p>
          </div>
          <Link
            href="/ativar-profissional"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-sm font-bold text-[#5B1A7E] transition-colors hover:bg-[#5B1A7E] hover:text-white"
          >
            Ativar perfil profissional
          </Link>
        </section>
      )}

      {/* Formulário de edição dos dados do perfil */}
      <section className="card-axpet p-6">
        <h2 className="font-display mb-4 text-xl font-extrabold text-[#5B1A7E]">
          Meus dados pessoais
        </h2>
        <ProfileEditor
          userId={currentUser.userId}
          initialFullName={profile.full_name}
          initialPhone={profile.phone ?? ""}
          email={profile.email}
        />
      </section>
    </div>
  );
}

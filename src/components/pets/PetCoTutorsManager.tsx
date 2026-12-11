"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LogOut,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface CoTutorItem {
  id: string;
  tutor_id: string;
  full_name: string;
  email: string;
  status: "pending" | "accepted" | "declined";
}

export function PetCoTutorsManager({
  petId,
  petName,
  primaryTutorName,
  isPrimaryOwner,
  currentUserId,
  initialCoTutors,
}: {
  petId: string;
  petName: string;
  primaryTutorName: string;
  isPrimaryOwner: boolean;
  currentUserId: string;
  initialCoTutors: CoTutorItem[];
}) {
  const router = useRouter();
  const [coTutors, setCoTutors] = useState<CoTutorItem[]>(initialCoTutors);
  const [email, setEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim().includes("@")) {
      setError("Informe o e-mail válido do tutor que deseja convidar.");
      return;
    }

    setInviting(true);
    try {
      const res = await fetch(`/api/pets/${petId}/tutors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível enviar o convite.");
        return;
      }

      setCoTutors((prev) => [
        data.invite as CoTutorItem,
        ...prev.filter((c) => c.id !== data.invite.id),
      ]);
      setEmail("");
      setSuccess(
        `Convite enviado para ${data.invite.full_name}! Assim que aceitar, ambos poderão gerenciar ${petName}.`
      );
      router.refresh();
    } catch {
      setError("Erro de conexão ao enviar convite.");
    } finally {
      setInviting(false);
    }
  }

  async function handleRemove(invite: CoTutorItem) {
    setBusyId(invite.id);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/pets/${petId}/tutors/${invite.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível remover co-tutor.");
        return;
      }

      if (invite.tutor_id === currentUserId) {
        router.push("/perfil/pets");
        router.refresh();
        return;
      }

      setCoTutors((prev) => prev.filter((c) => c.id !== invite.id));
      setSuccess("Co-tutor removido com sucesso.");
      router.refresh();
    } catch {
      setError("Erro de conexão ao remover co-tutor.");
    } finally {
      setBusyId(null);
    }
  }

  const visibleCoTutors = coTutors.filter((c) => c.status !== "declined");

  return (
    <section className="card-axpet mt-6 space-y-4 p-6 sm:p-8">
      <div>
        <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[#5B1A7E]">
          <Users className="h-6 w-6 text-[#FF7A00]" />
          Tutores e Co-tutores de {petName}
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Compartilhe o cuidado com seu cônjuge ou familiar! Co-tutores aceitos
          podem postar na rede social em nome de {petName}, atualizar a
          carteirinha e agendar serviços.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Lista de tutores */}
      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3">
          <div>
            <p className="text-sm font-extrabold text-[#5B1A7E]">
              {primaryTutorName}
            </p>
            <p className="text-xs text-[#6E6A78]">Tutor Principal (criador)</p>
          </div>
          <span className="rounded-full bg-[#EFE6F7] px-3 py-1 text-[11px] font-bold text-[#5B1A7E]">
            Principal
          </span>
        </div>

        {visibleCoTutors.map((ct) => (
          <div
            key={ct.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5B1A7E]/15 bg-white px-4 py-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-extrabold text-[#3D0F57]">
                  {ct.full_name}
                </p>
                {ct.status === "accepted" ? (
                  <span className="rounded-full bg-[#22A861]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#22A861]">
                    Co-tutor ativo
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB800]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#9A6B00]">
                    <Clock className="h-3 w-3" />
                    Convite pendente
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6E6A78]">{ct.email}</p>
            </div>

            {isPrimaryOwner ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                loading={busyId === ct.id}
                onClick={() => handleRemove(ct)}
                className="text-[#E5484D] hover:bg-[#E5484D]/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover
              </Button>
            ) : ct.tutor_id === currentUserId ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                loading={busyId === ct.id}
                onClick={() => handleRemove(ct)}
                className="text-[#E5484D] hover:bg-[#E5484D]/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair da co-tutoria
              </Button>
            ) : null}
          </div>
        ))}
      </div>

      {/* Formulário de convite (somente Tutor Principal) */}
      {isPrimaryOwner && (
        <form
          onSubmit={handleInvite}
          className="flex flex-col gap-2 pt-2 sm:flex-row"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail do cônjuge ou familiar cadastrado na AXPET..."
            className="h-11 flex-1 rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
          <Button type="submit" loading={inviting}>
            <UserPlus className="h-4 w-4" />
            Convidar co-tutor
          </Button>
        </form>
      )}
    </section>
  );
}

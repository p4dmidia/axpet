"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, PawPrint, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface PendingPetInvite {
  id: string;
  pet_id: string;
  pet_name: string;
  pet_avatar_url: string | null;
  inviter_name: string;
}

export function PetInvitesBanner({
  initialInvites,
}: {
  initialInvites: PendingPetInvite[];
}) {
  const router = useRouter();
  const [invites, setInvites] = useState(initialInvites);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (invites.length === 0) return null;

  async function respond(invite: PendingPetInvite, action: "accept" | "decline") {
    setBusyId(invite.id);
    try {
      const res = await fetch(
        `/api/pets/${invite.pet_id}/tutors/${invite.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      if (res.ok) {
        setInvites((prev) => prev.filter((i) => i.id !== invite.id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-3">
      {invites.map((inv) => (
        <div
          key={inv.id}
          className="card-axpet flex flex-col items-start justify-between gap-4 border-2 border-[#FF7A00]/35 bg-[#FFF7EE] p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FF7A00] bg-white">
              {inv.pet_avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={inv.pet_avatar_url}
                  alt={inv.pet_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <PawPrint className="h-6 w-6 text-[#FF7A00]" />
              )}
            </div>
            <div>
              <p className="font-display text-base font-extrabold text-[#5B1A7E]">
                Convite de co-tutoria para {inv.pet_name}
              </p>
              <p className="text-xs text-[#6E6A78]">
                <strong>{inv.inviter_name}</strong> convidou você para gerenciar
                junto o perfil, rede social e carteirinha de{" "}
                <strong>{inv.pet_name}</strong>.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              loading={busyId === inv.id}
              onClick={() => respond(inv, "accept")}
            >
              <Check className="h-4 w-4" />
              Aceitar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              loading={busyId === inv.id}
              onClick={() => respond(inv, "decline")}
            >
              <X className="h-4 w-4" />
              Recusar
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
}

export const APPOINTMENT_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  pending_confirmation: {
    label: "Aguardando confirmação",
    badgeClass: "bg-[#FFB800]/20 text-[#9A6B00]",
  },
  confirmed: {
    label: "Confirmado",
    badgeClass: "bg-[#22A861]/15 text-[#22A861]",
  },
  completed: {
    label: "Concluído",
    badgeClass: "bg-[#EFE6F7] text-[#5B1A7E]",
  },
  cancelled: {
    label: "Cancelado",
    badgeClass: "bg-[#E5484D]/15 text-[#E5484D]",
  },
};

export function formatDateTimeBR(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

export function formatTimeBR(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

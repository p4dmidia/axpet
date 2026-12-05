export const SPECIES_LABELS: Record<string, string> = {
  dog: "Cachorro",
  cat: "Gato",
  other: "Outro pet",
};

export const SIZE_LABELS: Record<string, string> = {
  small: "Pequeno",
  medium: "Médio",
  large: "Grande",
  giant: "Gigante",
};

export const SEX_LABELS: Record<string, string> = {
  male: "Macho",
  female: "Fêmea",
};

export const HEALTH_RECORD_LABELS: Record<
  string,
  { label: string; badgeClass: string; placeholder: string }
> = {
  vaccine: {
    label: "Vacina",
    badgeClass: "bg-[#22A861]/15 text-[#22A861]",
    placeholder: "Ex.: Vacina V10 (Polivalente)",
  },
  weight: {
    label: "Peso",
    badgeClass: "bg-[#EFE6F7] text-[#5B1A7E]",
    placeholder: "Ex.: Pesagem de rotina",
  },
  allergy: {
    label: "Alergia",
    badgeClass: "bg-[#E5484D]/15 text-[#E5484D]",
    placeholder: "Ex.: Alergia a shampoo perfumado",
  },
  note: {
    label: "Observação de saúde",
    badgeClass: "bg-[#FFB800]/20 text-[#9A6B00]",
    placeholder: "Ex.: Castrado em 2025, toma vermífugo trimestral",
  },
};

export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const parts = dateStr.slice(0, 10).split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

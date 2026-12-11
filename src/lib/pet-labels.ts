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

export type HealthRecordType =
  | "vaccine"
  | "dewormer"
  | "medication"
  | "procedure"
  | "exam"
  | "weight"
  | "allergy"
  | "note";

export const HEALTH_RECORD_LABELS: Record<
  string,
  { label: string; badgeClass: string; placeholder: string }
> = {
  vaccine: {
    label: "Vacina",
    badgeClass: "bg-[#22A861]/15 text-[#22A861]",
    placeholder: "Ex.: Vacina V10 (Polivalente)",
  },
  dewormer: {
    label: "Vermífugo",
    badgeClass: "bg-[#0EA5E9]/15 text-[#0369A1]",
    placeholder: "Ex.: Drontal Plus / Bravecto",
  },
  medication: {
    label: "Remédio",
    badgeClass: "bg-[#FF7A00]/15 text-[#C85A00]",
    placeholder: "Ex.: Apoquel 16mg — 1 comprimido ao dia",
  },
  procedure: {
    label: "Procedimento",
    badgeClass: "bg-[#5B1A7E]/15 text-[#5B1A7E]",
    placeholder: "Ex.: Limpeza de tártaro, curativo, tosa terapêutica",
  },
  exam: {
    label: "Exame / Laudo",
    badgeClass: "bg-[#7C3AED]/15 text-[#6D28D9]",
    placeholder: "Ex.: Hemograma completo, Ultrassom abdominal",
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
    placeholder: "Ex.: Castrado em 2025, sensibilidade no ouvido esquerdo",
  },
};

export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const parts = dateStr.slice(0, 10).split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function computeAgeLabel(birthDate: string): string {
  if (!birthDate) return "";
  const birth = new Date(`${birthDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return "";
  const now = new Date();
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months <= 0) return "Recém-nascido";
  if (months < 12) return months === 1 ? "1 mês" : `${months} meses`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (rem === 0) return years === 1 ? "1 ano" : `${years} anos`;
  return `${years} ${years === 1 ? "ano" : "anos"} e ${rem} ${
    rem === 1 ? "mês" : "meses"
  }`;
}

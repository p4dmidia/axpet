export type PetSizeKey = "all" | "small" | "medium" | "large" | "giant";

export const PET_SIZE_OPTIONS: Array<{
  value: PetSizeKey;
  label: string;
  shortLabel: string;
  weightHint: string;
}> = [
  {
    value: "all",
    label: "Todos os portes",
    shortLabel: "Todos os portes",
    weightHint: "Aceita qualquer porte",
  },
  {
    value: "small",
    label: "Porte Pequeno (até 10 kg)",
    shortLabel: "Porte Pequeno",
    weightHint: "até 10 kg",
  },
  {
    value: "medium",
    label: "Porte Médio (10 a 25 kg)",
    shortLabel: "Porte Médio",
    weightHint: "10 a 25 kg",
  },
  {
    value: "large",
    label: "Porte Grande (25 a 45 kg)",
    shortLabel: "Porte Grande",
    weightHint: "25 a 45 kg",
  },
  {
    value: "giant",
    label: "Porte Gigante (acima de 45 kg)",
    shortLabel: "Porte Gigante",
    weightHint: "acima de 45 kg",
  },
];

export function formatPetSizeLabel(size?: string | null): string {
  const found = PET_SIZE_OPTIONS.find((o) => o.value === size);
  return found ? found.shortLabel : "Todos os portes";
}

import { onlyDigits } from "@/lib/formatters";

export function isValidCpf(input: string): boolean {
  const cpf = onlyDigits(input);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(cpf[i]) * (10 - i);
  }
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(cpf[i]) * (11 - i);
  }
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(cpf[10]);
}

export function isValidCnpj(input: string): boolean {
  const cnpj = onlyDigits(input);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const calc = (base: string, weights: number[]) => {
    const total = weights.reduce((acc, w, idx) => acc + Number(base[idx]) * w, 0);
    const rem = total % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const d1 = calc(cnpj, weights1);
  if (d1 !== Number(cnpj[12])) return false;

  const d2 = calc(cnpj, weights2);
  return d2 === Number(cnpj[13]);
}

export function normalizeCnaeCode(code: string | number | null | undefined): string {
  return String(code ?? "").replace(/\D/g, "");
}

export function formatCnaeCode(code: string): string {
  const d = normalizeCnaeCode(code);
  if (d.length !== 7) return d;
  return `${d.slice(0, 4)}-${d.slice(4, 5)}/${d.slice(5, 7)}`;
}

export const DEFAULT_ALLOWED_PET_CNAES = [
  "7500100", // Atividades veterinárias
  "9609208", // Higiene e embelezamento de animais domésticos
  "9609207", // Alojamento de animais domésticos (hotel/creche)
  "4789004", // Comércio varejista de animais vivos e de artigos e alimentos para animais de estimação
  "4618499", // Representantes comerciais / artigos pet
  "4649499", // Comércio atacadista de artigos de uso pessoal e doméstico
  "4771704", // Comércio varejista de medicamentos veterinários
  "1066000", // Fabricação de alimentos para animais
  "8599699", // Outras atividades de ensino (adestramento)
];

export function parseAllowedCnaes(raw: string | null | undefined): string[] | null {
  const trimmed = (raw ?? "").trim();
  if (trimmed === "0") return null; // 0 = regra desativada (aceita qualquer CNAE ativo)
  if (!trimmed) return DEFAULT_ALLOWED_PET_CNAES;
  return trimmed
    .split(/[,\s;]+/)
    .map((c) => normalizeCnaeCode(c))
    .filter((c) => c.length >= 4);
}

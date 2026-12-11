import { onlyDigits } from "@/lib/formatters";
import { normalizeCnaeCode } from "@/lib/document-validation";

export interface ReceitaCnpjData {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  cnaePrimary: string;
  cnaePrimaryDesc: string;
  cnaeSecondary: { code: string; description: string }[];
  address: {
    zip: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
}

export async function lookupCnpjReceita(
  digits: string
): Promise<{ data?: ReceitaCnpjData; notFound?: boolean; error?: string }> {
  // 1) Tenta BrasilAPI
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 404) return { notFound: true };
    if (res.ok) {
      const d = await res.json();
      return {
        data: {
          cnpj: digits,
          razaoSocial: String(d.razao_social ?? ""),
          nomeFantasia: String(d.nome_fantasia || d.razao_social || ""),
          situacao: String(d.descricao_situacao_cadastral ?? "").toUpperCase(),
          cnaePrimary: normalizeCnaeCode(d.cnae_fiscal),
          cnaePrimaryDesc: String(d.cnae_fiscal_descricao ?? ""),
          cnaeSecondary: Array.isArray(d.cnaes_secundarios)
            ? d.cnaes_secundarios
                .map((c: { codigo?: string | number; descricao?: string }) => ({
                  code: normalizeCnaeCode(c.codigo),
                  description: String(c.descricao ?? ""),
                }))
                .filter((c: { code: string }) => c.code.length > 0)
            : [],
          address: {
            zip: onlyDigits(String(d.cep ?? "")),
            street: String(d.logradouro ?? ""),
            number: String(d.numero ?? ""),
            complement: String(d.complemento ?? ""),
            neighborhood: String(d.bairro ?? ""),
            city: String(d.municipio ?? ""),
            state: String(d.uf ?? "").toUpperCase(),
          },
        },
      };
    }
  } catch {
    // segue para fallback
  }

  // 2) Fallback: publica.cnpj.ws (base oficial Receita Federal)
  try {
    const res = await fetch(`https://publica.cnpj.ws/cnpj/${digits}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 404) return { notFound: true };
    if (res.ok) {
      const d = await res.json();
      const est = d.estabelecimento ?? {};
      const principal = est.atividade_principal ?? {};
      const secundarias = Array.isArray(est.atividades_secundarias)
        ? est.atividades_secundarias
        : [];
      return {
        data: {
          cnpj: digits,
          razaoSocial: String(d.razao_social ?? ""),
          nomeFantasia: String(est.nome_fantasia || d.razao_social || ""),
          situacao: String(est.situacao_cadastral ?? "").toUpperCase(),
          cnaePrimary: normalizeCnaeCode(principal.id || principal.subclasse),
          cnaePrimaryDesc: String(principal.descricao ?? ""),
          cnaeSecondary: secundarias
            .map((c: { id?: string; subclasse?: string; descricao?: string }) => ({
              code: normalizeCnaeCode(c.id || c.subclasse),
              description: String(c.descricao ?? ""),
            }))
            .filter((c: { code: string }) => c.code.length > 0),
          address: {
            zip: onlyDigits(String(est.cep ?? "")),
            street: [est.tipo_logradouro, est.logradouro]
              .filter(Boolean)
              .join(" "),
            number: String(est.numero ?? ""),
            complement: String(est.complemento ?? ""),
            neighborhood: String(est.bairro ?? ""),
            city: String(est.cidade?.nome ?? ""),
            state: String(est.estado?.sigla ?? "").toUpperCase(),
          },
        },
      };
    }
  } catch {
    // segue para fallback
  }

  // 3) Fallback: minhareceita.org
  try {
    const res = await fetch(`https://minhareceita.org/${digits}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 404) return { notFound: true };
    if (res.ok) {
      const d = await res.json();
      return {
        data: {
          cnpj: digits,
          razaoSocial: String(d.razao_social ?? ""),
          nomeFantasia: String(d.nome_fantasia || d.razao_social || ""),
          situacao: String(d.descricao_situacao_cadastral ?? "").toUpperCase(),
          cnaePrimary: normalizeCnaeCode(d.cnae_fiscal),
          cnaePrimaryDesc: String(d.cnae_fiscal_descricao ?? ""),
          cnaeSecondary: Array.isArray(d.cnaes_secundarios)
            ? d.cnaes_secundarios
                .map((c: { codigo?: string | number; descricao?: string }) => ({
                  code: normalizeCnaeCode(c.codigo),
                  description: String(c.descricao ?? ""),
                }))
                .filter((c: { code: string }) => c.code.length > 0)
            : [],
          address: {
            zip: onlyDigits(String(d.cep ?? "")),
            street: String(d.logradouro ?? ""),
            number: String(d.numero ?? ""),
            complement: String(d.complemento ?? ""),
            neighborhood: String(d.bairro ?? ""),
            city: String(d.municipio ?? ""),
            state: String(d.uf ?? "").toUpperCase(),
          },
        },
      };
    }
  } catch {
    // todos falharam
  }

  return {
    error:
      "Não foi possível consultar a Receita Federal neste momento (serviço externo ocupado). Tente novamente em alguns segundos.",
  };
}

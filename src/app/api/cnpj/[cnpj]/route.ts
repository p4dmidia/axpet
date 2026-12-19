import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { onlyDigits } from "@/lib/formatters";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  formatCnaeCode,
  isValidCnpj,
  parseAllowedCnaes,
} from "@/lib/document-validation";
import { lookupCnpjReceita } from "@/lib/cnpj-lookup";

export interface CnpjCheckResponse {
  valid: boolean;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  cnaePrimary: string;
  cnaePrimaryDesc: string;
  cnaeSecondary: { code: string; description: string }[];
  cnaeMatches: boolean;
  matchedCnaes: string[];
  address: {
    zip: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  error?: string;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ cnpj: string }> }
) {
  try {
    const ip = getClientIp(request);
    const allowed = await checkRateLimit({
      bucket: `cnpj:ip:${ip}`,
      maxHits: 15,
      windowSeconds: 600,
    });
    if (!allowed) {
      return NextResponse.json(
        {
          valid: false,
          error:
            "Limite temporário de consultas de CNPJ atingido. Tente novamente em alguns minutos.",
        },
        { status: 429 }
      );
    }

    const { cnpj: rawCnpj } = await params;
    const digits = onlyDigits(rawCnpj);

    if (!isValidCnpj(digits)) {
      return NextResponse.json(
        {
          valid: false,
          error:
            "CNPJ inválido. Verifique os 14 números informados (dígitos verificadores não conferem).",
        },
        { status: 400 }
      );
    }

    const rf = await lookupCnpjReceita(digits);
    if (rf.notFound) {
      return NextResponse.json(
        {
          valid: false,
          error: "CNPJ não encontrado na base da Receita Federal.",
        },
        { status: 404 }
      );
    }
    if (!rf.data) {
      return NextResponse.json(
        {
          valid: false,
          error:
            rf.error ||
            "Não foi possível consultar a Receita Federal agora. Tente novamente em instantes.",
        },
        { status: 502 }
      );
    }

    const data = rf.data;
    const isAtiva = data.situacao === "ATIVA";

    const supabase = await createClient();
    const { data: settings } = await supabase
      .from("platform_settings")
      .select("allowed_pet_cnaes")
      .eq("id", 1)
      .maybeSingle();

    const allowedList = parseAllowedCnaes(settings?.allowed_pet_cnaes);
    const allCompanyCnaes = [
      data.cnaePrimary,
      ...data.cnaeSecondary.map((c) => c.code),
    ].filter(Boolean);

    const matchedCnaes =
      allowedList === null
        ? allCompanyCnaes
        : allCompanyCnaes.filter((code) => allowedList.includes(code));

    const cnaeMatches = allowedList === null || matchedCnaes.length > 0;

    if (!isAtiva) {
      return NextResponse.json(
        {
          valid: false,
          cnpj: digits,
          situacao: data.situacao,
          cnaePrimary: data.cnaePrimary,
          cnaePrimaryDesc: data.cnaePrimaryDesc,
          cnaeMatches: false,
          error: `Este CNPJ está com situação "${
            data.situacao || "IRREGULAR"
          }" na Receita Federal. Apenas empresas com CNPJ ATIVO podem se cadastrar.`,
        },
        { status: 422 }
      );
    }

    if (!cnaeMatches) {
      return NextResponse.json(
        {
          valid: false,
          cnpj: digits,
          razaoSocial: data.razaoSocial,
          nomeFantasia: data.nomeFantasia,
          situacao: data.situacao,
          cnaePrimary: data.cnaePrimary,
          cnaePrimaryDesc: data.cnaePrimaryDesc,
          cnaeSecondary: data.cnaeSecondary,
          cnaeMatches: false,
          matchedCnaes: [],
          error: `O CNAE deste CNPJ (${formatCnaeCode(
            data.cnaePrimary
          )} — ${
            data.cnaePrimaryDesc
          }) não corresponde às atividades do mercado pet permitidas na AXPET. Confira se digitou o CNPJ correto ou selecione outra conta.`,
        },
        { status: 422 }
      );
    }

    const payload: CnpjCheckResponse = {
      valid: true,
      cnpj: digits,
      razaoSocial: data.razaoSocial,
      nomeFantasia: data.nomeFantasia,
      situacao: data.situacao,
      cnaePrimary: data.cnaePrimary,
      cnaePrimaryDesc: data.cnaePrimaryDesc,
      cnaeSecondary: data.cnaeSecondary,
      cnaeMatches: true,
      matchedCnaes,
      address: data.address,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { valid: false, error: "Erro interno ao validar CNPJ." },
      { status: 500 }
    );
  }
}

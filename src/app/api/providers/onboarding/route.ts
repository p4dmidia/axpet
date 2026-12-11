import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { onlyDigits, slugify } from "@/lib/formatters";
import {
  formatCnaeCode,
  isValidCnpj,
  isValidCpf,
  parseAllowedCnaes,
} from "@/lib/document-validation";
import { lookupCnpjReceita } from "@/lib/cnpj-lookup";

const onboardingSchema = z.object({
  type: z.enum(["professional", "company"]),
  business_name: z.string().min(2, "Informe o nome comercial ou profissional."),
  document_number: z.string().min(11, "Informe um CPF ou CNPJ válido."),
  cnpj_card_path: z.string().nullable().optional(),
  phone: z.string().min(8, "Informe um telefone/WhatsApp válido."),
  description: z.string().max(800).optional().default(""),
  address_zip: z.string().min(8, "Informe um CEP válido."),
  address_street: z.string().min(2, "Informe a rua/logradouro."),
  address_number: z.string().min(1, "Informe o número."),
  address_complement: z.string().optional().default(""),
  address_neighborhood: z.string().min(2, "Informe o bairro."),
  address_city: z.string().min(2, "Informe a cidade."),
  address_state: z.string().length(2, "Informe a UF (2 letras)."),
  serves_at_home: z.boolean().default(false),
  category_ids: z
    .array(z.string().uuid())
    .min(1, "Selecione pelo menos uma categoria de serviço."),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Você precisa estar logado para concluir o cadastro." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Dados inválidos no formulário.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const data = parsed.data;
    const digits = onlyDigits(data.document_number);
    const documentType = data.type === "company" ? "cnpj" : "cpf";

    // Consulta regras configuráveis no banco (Regra de Ouro 2)
    const { data: settings } = await supabase
      .from("platform_settings")
      .select("manual_provider_approval, allowed_pet_cnaes")
      .eq("id", 1)
      .maybeSingle();

    let cnaePrimary: string | null = null;
    let cnaePrimaryDesc: string | null = null;
    let cnaeSecondary: { code: string; description: string }[] = [];
    let cnaeVerified = false;
    let cnpjStatus: string | null = null;

    if (documentType === "cpf") {
      if (!isValidCpf(digits)) {
        return NextResponse.json(
          { error: "CPF inválido. Confira os 11 dígitos informados." },
          { status: 400 }
        );
      }
    } else {
      if (!isValidCnpj(digits)) {
        return NextResponse.json(
          { error: "CNPJ inválido. Confira os 14 dígitos informados." },
          { status: 400 }
        );
      }

      // Validação oficial em tempo real na Receita Federal (BrasilAPI + fallbacks)
      const rf = await lookupCnpjReceita(digits);
      if (rf.notFound || !rf.data) {
        return NextResponse.json(
          {
            error: rf.notFound
              ? "CNPJ não encontrado na Receita Federal."
              : rf.error ||
                "Não foi possível validar o CNPJ na Receita Federal agora. Tente novamente.",
          },
          { status: 422 }
        );
      }

      cnpjStatus = rf.data.situacao;
      if (cnpjStatus !== "ATIVA") {
        return NextResponse.json(
          {
            error: `Este CNPJ está com situação "${
              cnpjStatus || "IRREGULAR"
            }" na Receita Federal. Apenas empresas ATIVAS podem se cadastrar.`,
          },
          { status: 422 }
        );
      }

      cnaePrimary = rf.data.cnaePrimary;
      cnaePrimaryDesc = rf.data.cnaePrimaryDesc;
      cnaeSecondary = rf.data.cnaeSecondary;

      const allowedList = parseAllowedCnaes(settings?.allowed_pet_cnaes);
      const allCnaes = [cnaePrimary, ...cnaeSecondary.map((c) => c.code)].filter(
        Boolean
      );
      cnaeVerified =
        allowedList === null ||
        allCnaes.some((code) => allowedList.includes(code));

      if (!cnaeVerified) {
        return NextResponse.json(
          {
            error: `O CNAE deste CNPJ (${formatCnaeCode(
              cnaePrimary
            )} — ${cnaePrimaryDesc}) não corresponde às atividades pet permitidas na AXPET. Corrija o CNPJ informado.`,
          },
          { status: 422 }
        );
      }
    }

    // Verifica se o usuário já possui provider cadastrado
    const { data: existingProvider } = await supabase
      .from("providers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingProvider) {
      return NextResponse.json(
        { error: "Você já possui um perfil profissional/empresa cadastrado." },
        { status: 409 }
      );
    }

    const requiresManualApproval = settings?.manual_provider_approval ?? true;
    const approvalStatus = requiresManualApproval ? "pending" : "approved";

    const baseSlug = slugify(data.business_name) || `axpet-${user.id.slice(0, 6)}`;
    let finalSlug = baseSlug;
    const { data: slugTaken } = await supabase
      .from("providers")
      .select("id")
      .eq("slug", finalSlug)
      .maybeSingle();

    if (slugTaken) {
      finalSlug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const { data: createdProvider, error: insertError } = await supabase
      .from("providers")
      .insert({
        user_id: user.id,
        type: data.type,
        business_name: data.business_name.trim(),
        slug: finalSlug,
        document_type: documentType,
        document_number: digits,
        cnpj_card_path: documentType === "cnpj" ? data.cnpj_card_path : null,
        cnae_primary: cnaePrimary,
        cnae_primary_desc: cnaePrimaryDesc,
        cnae_secondary: cnaeSecondary,
        cnae_verified: cnaeVerified,
        cnpj_status: cnpjStatus,
        description: data.description.trim(),
        phone: data.phone.trim(),
        whatsapp: onlyDigits(data.phone),
        address_zip: onlyDigits(data.address_zip),
        address_street: data.address_street.trim(),
        address_number: data.address_number.trim(),
        address_complement: data.address_complement?.trim() || null,
        address_neighborhood: data.address_neighborhood.trim(),
        address_city: data.address_city.trim(),
        address_state: data.address_state.toUpperCase(),
        serves_at_home: data.serves_at_home,
        approval_status: approvalStatus,
      })
      .select("id, slug, approval_status")
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: "Erro ao salvar cadastro profissional: " + insertError.message },
        { status: 500 }
      );
    }

    const categoryRows = data.category_ids.map((category_id) => ({
      provider_id: createdProvider.id,
      category_id,
    }));
    await supabase.from("provider_categories").insert(categoryRows);

    await supabase
      .from("profiles")
      .update({
        is_provider: true,
        phone: data.phone.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    await supabase.from("notifications").insert({
      user_id: user.id,
      title:
        approvalStatus === "approved"
          ? "Cadastro profissional aprovado!"
          : "Cadastro profissional em análise",
      body:
        approvalStatus === "approved"
          ? "Sua página já está visível na AXPET. Cadastre seus serviços e horários no painel."
          : "Recebemos seu cadastro! Nossa equipe vai analisar e aprovar em breve.",
      link_url: "/perfil",
    });

    return NextResponse.json({
      provider: createdProvider,
      approval_status: approvalStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao processar cadastro profissional." },
      { status: 500 }
    );
  }
}

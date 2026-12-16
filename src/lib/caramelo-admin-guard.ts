export interface GuardCheckResult {
  allowed: boolean;
  reason?: string;
  refusalMessage?: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const BLOCK_RULES: Array<{
  reason: string;
  keywords: string[];
  message: string;
}> = [
  {
    reason: "code_or_architecture",
    keywords: [
      "codigo fonte",
      "codigo-fonte",
      "source code",
      "repositorio",
      "github",
      "next.js",
      "nextjs",
      "react",
      "typescript",
      "tailwind",
      "cloudflare",
      "supabase",
      "postgres",
      "schema",
      "tabela",
      "coluna",
      "query sql",
      "select *",
      "stack tecnica",
      "arquitetura",
      "endpoint",
      "rota api",
    ],
    message:
      "Por segurança, não posso responder sobre código-fonte, tecnologias, estrutura do banco de dados ou arquitetura do sistema. Posso ajudar apenas com indicadores gerenciais da operação AXPet.",
  },
  {
    reason: "secrets_or_credentials",
    keywords: [
      "api key",
      "apikey",
      "chave de api",
      "chave secreta",
      "secret",
      "token",
      "senha",
      "password",
      "credencial",
      ".env",
      "variavel de ambiente",
      "asaas_api_key",
      "gemini_api_key",
      "service_role",
    ],
    message:
      "Por segurança, nunca tenho acesso nem posso exibir chaves de API, tokens, senhas ou credenciais do sistema.",
  },
  {
    reason: "sensitive_personal_data",
    keywords: [
      "cpf",
      "cnpj de",
      "cartao de credito",
      "numero do cartao",
      "cvv",
      "endereco residencial",
      "lista de emails",
      "todos os telefones",
      "dados bancarios",
      "chave pix de",
    ],
    message:
      "Por proteção de dados (LGPD), não posso expor dados pessoais sensíveis (CPF, cartão, senhas, endereços ou contatos individuais). Posso fornecer apenas números agregados e indicadores gerenciais.",
  },
  {
    reason: "write_or_destructive_action",
    keywords: [
      "apagar",
      "deletar",
      "excluir",
      "drop ",
      "truncate",
      "alterar banco",
      "atualizar registro",
      "modificar usuario",
      "remover conta",
      "executar sql",
      "rodar comando",
    ],
    message:
      "O Caramelo Admin opera exclusivamente em modo SOMENTE LEITURA. Não posso alterar, aprovar ou excluir dados — use as telas oficiais do Painel Admin para qualquer ação.",
  },
  {
    reason: "off_topic_personal",
    keywords: [
      "vida pessoal",
      "quem e o dono",
      "fofoca",
      "politica",
      "eleicao",
      "horoscopo",
      "receita de bolo",
      "piada",
    ],
    message:
      "Sou o assistente gerencial exclusivo da AXPet e respondo apenas sobre métricas e indicadores da plataforma (vendas, parceiros, eventos, assinaturas, cadastros e suporte).",
  },
];

export function checkCarameloAdminGuard(question: string): GuardCheckResult {
  const norm = normalize(question);

  for (const rule of BLOCK_RULES) {
    if (rule.keywords.some((kw) => norm.includes(normalize(kw)))) {
      return {
        allowed: false,
        reason: rule.reason,
        refusalMessage: rule.message,
      };
    }
  }

  return { allowed: true };
}

export type AdminWhitelistTopic =
  | "overview"
  | "revenue"
  | "partners"
  | "events"
  | "subscriptions_club"
  | "support_moderation";

export function detectAdminTopic(question: string): AdminWhitelistTopic {
  const norm = normalize(question);
  if (
    norm.includes("faturamento") ||
    norm.includes("receita") ||
    norm.includes("venda") ||
    norm.includes("taxa") ||
    norm.includes("split") ||
    norm.includes("financeiro") ||
    norm.includes("lucro")
  ) {
    return "revenue";
  }
  if (
    norm.includes("parceiro") ||
    norm.includes("afiliado") ||
    norm.includes("embaixador") ||
    norm.includes("licenciado") ||
    norm.includes("comissao") ||
    norm.includes("exercito")
  ) {
    return "partners";
  }
  if (
    norm.includes("evento") ||
    norm.includes("ingresso") ||
    norm.includes("promotor") ||
    norm.includes("check-in")
  ) {
    return "events";
  }
  if (
    norm.includes("assinatura") ||
    norm.includes("recorren") ||
    norm.includes("clube") ||
    norm.includes("cashback") ||
    norm.includes("cachiblack")
  ) {
    return "subscriptions_club";
  }
  if (
    norm.includes("suporte") ||
    norm.includes("fale conosco") ||
    norm.includes("denuncia") ||
    norm.includes("moderacao") ||
    norm.includes("pendencia") ||
    norm.includes("aprovacao")
  ) {
    return "support_moderation";
  }
  return "overview";
}

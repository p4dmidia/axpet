import Link from "next/link";
import {
  CheckCircle2,
  Cookie,
  FileText,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "LGPD e Direitos do Titular — AXPET",
  description:
    "Portal de transparência LGPD (Lei nº 13.709/2018) da AXPET: seus direitos, bases legais, cookies e canal do Encarregado (DPO).",
};

const LGPD_RIGHTS = [
  {
    title: "Confirmação e Acesso",
    desc: "Confirmar a existência de tratamento e acessar todos os seus dados pessoais armazenados na plataforma.",
  },
  {
    title: "Correção de Dados",
    desc: "Atualizar dados incompletos, inexatos ou desatualizados diretamente em Meu Perfil ou Meus Pets.",
  },
  {
    title: "Anonimização ou Eliminação",
    desc: "Solicitar a exclusão ou anonimização de dados desnecessários, excessivos ou tratados com base no consentimento.",
  },
  {
    title: "Portabilidade",
    desc: "Solicitar a exportação dos seus dados cadastrais e do prontuário do seu pet em formato legível.",
  },
  {
    title: "Informação sobre Compartilhamento",
    desc: "Saber exatamente com quais parceiros (profissionais, gateway Asaas, infraestrutura) seus dados são compartilhados.",
  },
  {
    title: "Revogação do Consentimento",
    desc: "Revogar autorizações opcionais (como localização ou compartilhamento de carteirinha) a qualquer momento.",
  },
];

const DATA_MAP = [
  {
    category: "Cadastro (Nome, e-mail, telefone)",
    purpose: "Identificação, login seguro, comunicações de agendamento e pedidos",
    basis: "Execução de contrato (Art. 7º, V)",
  },
  {
    category: "CPF / CNPJ e CNAE (Profissionais/Empresas)",
    purpose: "Verificação antifraude na Receita Federal e repasse financeiro (split)",
    basis: "Obrigação legal e execução de contrato (Art. 7º, II e V)",
  },
  {
    category: "Prontuário e exames do Pet",
    purpose: "Histórico privado de saúde do pet e apoio a veterinários/especialistas quando autorizado",
    basis: "Execução de contrato e consentimento (Art. 7º, I e V)",
  },
  {
    category: "Pagamentos (PIX / Cartão via Asaas)",
    purpose: "Liquidação financeira segura e divisão automática de valores",
    basis: "Execução de contrato e obrigação legal (Art. 7º, II e V)",
  },
  {
    category: "Geolocalização (opcional)",
    purpose: "Exibir profissionais e petshops próximos a você no mapa",
    basis: "Consentimento (Art. 7º, I)",
  },
];

export default async function LgpdPage() {
  let platformName = "AXPET";
  let supportEmail = "contato@axpet.com.br";

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("platform_settings")
        .select("platform_name, support_email")
        .eq("id", 1)
        .maybeSingle();

      if (data?.platform_name) platformName = data.platform_name;
      if (data?.support_email) supportEmail = data.support_email;
    } catch {
      // usa valores padrão
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:py-10">
      {/* Navegação legal */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/termos"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#5B1A7E]/15 bg-white px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
        >
          <FileText className="h-3.5 w-3.5" />
          Termos de Uso
        </Link>
        <Link
          href="/privacidade"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#5B1A7E]/15 bg-white px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
        >
          <Lock className="h-3.5 w-3.5" />
          Política de Privacidade
        </Link>
        <Link
          href="/lgpd"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1A7E] px-4 py-2 text-xs font-bold text-white"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          LGPD e Direitos do Titular
        </Link>
      </div>

      {/* Cabeçalho */}
      <section className="card-axpet space-y-4 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22A861]/15 px-3 py-1 text-xs font-bold text-[#22A861]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Lei nº 13.709/2018 • Portal de Transparência {platformName}
        </span>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          LGPD — Proteção de Dados e Direitos do Titular
        </h1>
        <p className="text-sm leading-relaxed text-[#2B2B33]">
          Na <strong>{platformName}</strong>, você tem controle total sobre os
          seus dados pessoais e sobre o prontuário privado dos seus pets. Esta
          página reúne, em linguagem simples, como tratamos seus dados e como
          exercer os direitos garantidos pelo <strong>Art. 18 da LGPD</strong>.
        </p>
      </section>

      {/* Direitos do titular */}
      <section className="space-y-3">
        <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[#5B1A7E]">
          <UserCheck className="h-6 w-6 text-[#FF7A00]" />
          Seus direitos garantidos pela LGPD
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {LGPD_RIGHTS.map((r) => (
            <div key={r.title} className="card-axpet p-4">
              <p className="flex items-center gap-2 font-display text-base font-extrabold text-[#5B1A7E]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22A861]" />
                {r.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#6E6A78]">
                {r.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Mapa transparente de dados */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Quais dados tratamos e por quê
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#5B1A7E]/15 text-[#5B1A7E]">
                <th className="py-2.5 pr-4 font-extrabold">Categoria de dado</th>
                <th className="py-2.5 pr-4 font-extrabold">Finalidade</th>
                <th className="py-2.5 font-extrabold">Base legal (LGPD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#5B1A7E]/10 text-[#2B2B33]">
              {DATA_MAP.map((row) => (
                <tr key={row.category}>
                  <td className="py-3 pr-4 font-bold text-[#3D0F57]">
                    {row.category}
                  </td>
                  <td className="py-3 pr-4 text-[#6E6A78]">{row.purpose}</td>
                  <td className="py-3 font-semibold text-[#5B1A7E]">
                    {row.basis}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cookies */}
      <section className="card-axpet space-y-2 p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Cookie className="h-5 w-5 text-[#FF7A00]" />
          Política de Cookies
        </h2>
        <p className="text-sm leading-relaxed text-[#6E6A78]">
          A {platformName} utiliza apenas{" "}
          <strong className="text-[#3D0F57]">cookies estritamente necessários</strong>{" "}
          para manter sua sessão de login ativa, preservar itens no seu carrinho
          de compras e lembrar que você já visualizou o aviso de privacidade.
          Não vendemos dados de navegação nem utilizamos rastreadores
          publicitários de terceiros.
        </p>
      </section>

      {/* Canal do DPO */}
      <section className="card-axpet flex flex-col items-start justify-between gap-4 border-2 border-[#5B1A7E]/20 bg-[#FBF8FD] p-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
            <Mail className="h-5 w-5 text-[#FF7A00]" />
            Encarregado pelo Tratamento de Dados (DPO)
          </h2>
          <p className="text-sm text-[#6E6A78]">
            Para solicitar acesso, portabilidade, revogação de consentimento ou
            exclusão definitiva da conta, envie um e-mail para o nosso canal
            dedicado. Respondemos em até <strong>15 dias</strong> conforme a
            LGPD.
          </p>
        </div>
        <a
          href={`mailto:${supportEmail}?subject=Solicita%C3%A7%C3%A3o%20LGPD%20-%20${encodeURIComponent(platformName)}`}
          className="bg-brand-orange-gradient inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.45)]"
        >
          <Mail className="h-4 w-4" />
          {supportEmail}
        </a>
      </section>
    </div>
  );
}

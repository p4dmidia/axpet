import Link from "next/link";
import { FileText, Lock, ShieldCheck } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getDefaultPrivacyPolicy } from "@/lib/legal-defaults";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Política de Privacidade — AXPET",
  description:
    "Como a AXPET coleta, protege e trata seus dados pessoais em conformidade com a LGPD.",
};

export default async function PrivacidadePage() {
  let platformName = "AXPET";
  let supportEmail = "contato@axpet.com.br";
  let customPolicy: string | null = null;
  let updatedAt: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("platform_settings")
        .select("platform_name, support_email, privacy_policy, updated_at")
        .eq("id", 1)
        .maybeSingle();

      if (data?.platform_name) platformName = data.platform_name;
      if (data?.support_email) supportEmail = data.support_email;
      if (data?.privacy_policy && data.privacy_policy.trim().length >= 120) {
        customPolicy = data.privacy_policy;
      }
      updatedAt = data?.updated_at ?? null;
    } catch {
      // usa texto padrão oficial
    }
  }

  const content =
    customPolicy || getDefaultPrivacyPolicy(platformName, supportEmail);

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
          className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1A7E] px-4 py-2 text-xs font-bold text-white"
        >
          <Lock className="h-3.5 w-3.5" />
          Política de Privacidade
        </Link>
        <Link
          href="/lgpd"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#5B1A7E]/15 bg-white px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          LGPD e Direitos do Titular
        </Link>
      </div>

      <article className="card-axpet space-y-5 p-6 sm:p-8">
        <header className="border-b border-[#5B1A7E]/10 pb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E]">
            <Lock className="h-3.5 w-3.5 text-[#FF7A00]" />
            Privacidade & Proteção de Dados • {platformName}
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            Política de Privacidade
          </h1>
          <p className="mt-1 text-xs font-semibold text-[#6E6A78]">
            Última atualização:{" "}
            {updatedAt
              ? new Date(updatedAt).toLocaleDateString("pt-BR")
              : "Dezembro de 2026"}
          </p>
        </header>

        <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#2B2B33]">
          {content}
        </div>
      </article>
    </div>
  );
}

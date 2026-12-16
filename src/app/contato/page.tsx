import Link from "next/link";
import { HelpCircle, Mail, MessageSquareHeart } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  ContactForm,
  type UserSupportMessage,
} from "@/components/support/ContactForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Fale Conosco e Sugestões — AXPET",
  description:
    "Envie dúvidas, sugestões de melhoria, propostas de parceria ou reporte problemas para a equipe AXPET.",
};

export default async function ContatoPage() {
  const currentUser = await getCurrentUserContext();
  let supportEmail = "contato@axpet.com.br";
  let supportPhone = "";
  let myMessages: UserSupportMessage[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const [settingsRes, msgsRes] = await Promise.all([
        supabase
          .from("platform_settings")
          .select("support_email, support_phone")
          .eq("id", 1)
          .maybeSingle(),
        currentUser
          ? supabase
              .from("support_messages")
              .select(
                "id, category, subject, message, status, admin_reply, replied_at, created_at"
              )
              .eq("user_id", currentUser.userId)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [] }),
      ]);

      if (settingsRes.data?.support_email) {
        supportEmail = settingsRes.data.support_email;
      }
      if (settingsRes.data?.support_phone) {
        supportPhone = settingsRes.data.support_phone;
      }
      myMessages = (msgsRes.data as UserSupportMessage[] | null) ?? [];
    } catch {
      // mantém fallback seguro
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E]">
            <MessageSquareHeart className="h-3.5 w-3.5 text-[#FF7A00]" />
            Atendimento & Sugestões AXPET
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            Fale Conosco
          </h1>
          <p className="mt-1 text-sm text-[#6E6A78]">
            Tem uma dúvida, sugestão de melhoria ou quer falar com nossa equipe?
            Mande sua mensagem abaixo!
          </p>
        </div>

        <Link
          href="/ajuda"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
        >
          <HelpCircle className="h-4 w-4 text-[#FF7A00]" />
          Ver Central de Ajuda
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#FF7A00]">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">E-mail oficial</p>
            <p className="text-sm font-extrabold text-[#5B1A7E]">
              {supportEmail}
            </p>
          </div>
        </div>
        {supportPhone && (
          <div className="card-axpet flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#22A861]/15 text-[#22A861]">
              <MessageSquareHeart className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#6E6A78]">
                WhatsApp / Suporte
              </p>
              <p className="text-sm font-extrabold text-[#5B1A7E]">
                {supportPhone}
              </p>
            </div>
          </div>
        )}
      </div>

      <ContactForm
        userId={currentUser?.userId ?? null}
        defaultName={currentUser?.profile.full_name ?? ""}
        defaultEmail={currentUser?.profile.email ?? ""}
        initialMessages={myMessages}
      />
    </div>
  );
}

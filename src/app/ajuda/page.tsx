import { getCurrentUserContext } from "@/lib/auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  HelpCenterClient,
  type HelpArticleItem,
} from "@/components/support/HelpCenterClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Central de Ajuda — AXPET",
  description:
    "Biblioteca de ajuda da AXPET com guias por perfil (Tutor, Profissional e Empresa) e tour guiado interativo.",
};

export default async function AjudaPage() {
  const currentUser = await getCurrentUserContext();
  let articles: HelpArticleItem[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("help_articles")
        .select("id, audience, category, question, answer")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      articles = (data as HelpArticleItem[] | null) ?? [];
    } catch {
      articles = [];
    }
  }

  const defaultAudience: "all" | "tutor" | "provider" | "company" =
    currentUser?.provider?.type === "company"
      ? "company"
      : currentUser?.provider
      ? "provider"
      : currentUser
      ? "tutor"
      : "all";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <HelpCenterClient
        articles={articles}
        defaultAudience={defaultAudience}
        isLoggedIn={Boolean(currentUser)}
      />
    </div>
  );
}

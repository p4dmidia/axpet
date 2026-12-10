import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActivateProviderForm } from "@/components/auth/ActivateProviderForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ativar Perfil Profissional — AXPET",
};

export default async function AtivarProfissionalPage() {
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect("/entrar?next=/ativar-profissional");
  }
  if (currentUser.provider) {
    redirect("/perfil");
  }

  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("kind", "service")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <ActivateProviderForm
        categories={categories ?? []}
        defaultPhone={currentUser.profile.phone ?? ""}
      />
    </div>
  );
}

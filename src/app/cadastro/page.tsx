import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RegisterFlow } from "@/components/auth/RegisterFlow";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Criar conta — AXPET",
};

export default async function CadastroPage() {
  const currentUser = await getCurrentUserContext();
  if (currentUser) {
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
      <RegisterFlow categories={categories ?? []} />
    </div>
  );
}

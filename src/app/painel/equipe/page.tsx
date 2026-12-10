import { redirect } from "next/navigation";
import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import {
  StaffManager,
  type StaffMember,
} from "@/components/panel/StaffManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Equipe — Painel AXPET",
};

export default async function PainelEquipePage() {
  const { provider } = await requireProviderContext();
  if (provider.type !== "company") {
    redirect("/painel");
  }

  const supabase = await createClient();
  const { data: staff } = await supabase
    .from("provider_staff")
    .select("id, name, role_title, avatar_url, is_active")
    .eq("provider_id", provider.id)
    .order("created_at", { ascending: false });

  return (
    <StaffManager
      providerId={provider.id}
      initialStaff={(staff as StaffMember[] | null) ?? []}
    />
  );
}

import { requireAdminContext } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  ApprovalsManager,
  type AdminProviderRow,
} from "@/components/admin/ApprovalsManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Aprovações — Admin AXPET",
};

export default async function AdminAprovacoesPage() {
  await requireAdminContext();
  const supabase = createAdminClient();

  const { data } = await supabase
    .from("providers")
    .select(
      "id, user_id, type, business_name, slug, document_type, document_number, cnpj_card_path, cnae_primary, cnae_primary_desc, cnae_verified, cnpj_status, description, phone, address_city, address_state, approval_status, rejection_reason, created_at"
    )
    .order("created_at", { ascending: false });

  return (
    <ApprovalsManager
      initialProviders={(data as AdminProviderRow[] | null) ?? []}
    />
  );
}

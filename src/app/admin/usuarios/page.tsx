import { requireAdminContext } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  UsersManager,
  type AdminUserRow,
} from "@/components/admin/UsersManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Usuários — Admin AXPET",
};

export default async function AdminUsuariosPage() {
  const admin = await requireAdminContext();
  const supabase = createAdminClient();

  const { data } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, phone, is_tutor, is_provider, is_admin, is_blocked, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <UsersManager
      currentAdminId={admin.userId}
      initialUsers={(data as AdminUserRow[] | null) ?? []}
    />
  );
}

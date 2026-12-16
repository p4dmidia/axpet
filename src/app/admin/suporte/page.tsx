import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  SupportManager,
  type AdminSupportMessage,
} from "@/components/admin/SupportManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Fale Conosco e Sugestões — Admin AXPET",
};

export default async function AdminSuportePage() {
  const admin = await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("support_messages")
    .select(
      "id, user_id, name, email, category, subject, message, status, admin_reply, replied_at, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <SupportManager
      adminUserId={admin.userId}
      initialMessages={(data as AdminSupportMessage[] | null) ?? []}
    />
  );
}

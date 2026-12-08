import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  ReportsManager,
  type AdminReportRow,
} from "@/components/admin/ReportsManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Denúncias — Admin AXPET",
};

export default async function AdminDenunciasPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("reports")
    .select(
      "id, target_type, target_id, reason, status, created_at, profiles!reports_reporter_id_fkey(full_name)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const rows: AdminReportRow[] = (data ?? []).map((r) => {
    const prof = r.profiles as unknown as { full_name: string } | null;
    return {
      id: r.id,
      target_type: r.target_type,
      target_id: r.target_id,
      reason: r.reason,
      status: r.status as "open" | "resolved" | "dismissed",
      reporter_name: prof?.full_name || "Usuário",
      created_at: r.created_at,
    };
  });

  return <ReportsManager initialReports={rows} />;
}

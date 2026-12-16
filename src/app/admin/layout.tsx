import { ShieldCheck } from "lucide-react";
import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminContext();
  const supabase = await createClient();

  const [
    { count: pendingCount },
    { count: openReportsCount },
    { count: pendingCommunityCount },
    { count: openSupportCount },
    { count: pendingPartnersCount },
    { count: pendingEventsCount },
  ] = await Promise.all([
    supabase
      .from("providers")
      .select("id", { count: "exact", head: true })
      .eq("approval_status", "pending"),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("community_members")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("support_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("partners")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending_approval"),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("approval_status", "pending"),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#FF7A00] uppercase">
              <ShieldCheck className="h-4 w-4" />
              Administração AXPET
            </p>
            <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
              Painel do Admin
            </h1>
          </div>
        </div>

        <AdminNav
          pendingCount={pendingCount ?? 0}
          openReportsCount={openReportsCount ?? 0}
          pendingCommunityCount={pendingCommunityCount ?? 0}
          openSupportCount={openSupportCount ?? 0}
          pendingPartnersCount={pendingPartnersCount ?? 0}
          pendingEventsCount={pendingEventsCount ?? 0}
        />
      </div>

      {children}
    </div>
  );
}

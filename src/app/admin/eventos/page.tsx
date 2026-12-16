import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  AdminEventsClient,
  type AdminEventItem,
} from "@/components/admin/AdminEventsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Eventos — Admin AXPET",
};

export default async function AdminEventosPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select(
      "id, slug, title, category, starts_at, venue_name, city, state, is_online, approval_status, rejection_reason, event_promoters(display_name, user_id, pix_key), event_ticket_lots(id, quantity_sold)"
    )
    .order("created_at", { ascending: false });

  const events: AdminEventItem[] = (data ?? []).map((row) => {
    const prom = row.event_promoters as unknown as {
      display_name?: string;
      user_id?: string;
      pix_key?: string;
    } | null;
    const lots = (row.event_ticket_lots as unknown as Array<{
      id: string;
      quantity_sold: number;
    }>) ?? [];

    return {
      id: row.id as string,
      slug: row.slug as string,
      title: row.title as string,
      category: row.category as string,
      starts_at: row.starts_at as string,
      venue_name: (row.venue_name as string) ?? "",
      city: (row.city as string) ?? "",
      state: (row.state as string) ?? "",
      is_online: Boolean(row.is_online),
      approval_status: row.approval_status as
        | "pending"
        | "approved"
        | "rejected",
      rejection_reason: (row.rejection_reason as string | null) ?? null,
      promoter_name: prom?.display_name ?? "Promotor",
      promoter_user_id: prom?.user_id ?? "",
      promoter_pix_key: prom?.pix_key ?? "",
      lots_count: lots.length,
      tickets_sold: lots.reduce((acc, l) => acc + Number(l.quantity_sold || 0), 0),
    };
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Moderação de Eventos Pet
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Aprove ou recuse eventos enviados por promotores. A taxa e o modo
          (somar ao comprador ou descontar do promotor) ficam em Configurações.
        </p>
      </div>

      <AdminEventsClient initialEvents={events} />
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  PromoterDashboardClient,
  type PromoterEventSummary,
  type PromoterProfileRow,
} from "@/components/events/PromoterDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Painel do Promotor de Eventos — AXPET",
};

export default async function PromotorEventosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar?next=/comunidade/eventos/promotor");
  }

  const [{ data: profile }, { data: promoterData }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("event_promoters")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  let events: PromoterEventSummary[] = [];

  if (promoterData) {
    const { data: evRows } = await supabase
      .from("events")
      .select(
        "id, slug, title, category, starts_at, city, state, is_online, approval_status, rejection_reason, event_tickets(status, promoter_net)"
      )
      .eq("promoter_id", promoterData.id)
      .order("created_at", { ascending: false });

    events = (evRows ?? []).map((row) => {
      const tickets = (row.event_tickets as unknown as Array<{
        status: string;
        promoter_net: number;
      }>) ?? [];
      const activeTickets = tickets.filter(
        (t) => t.status === "valid" || t.status === "checked_in"
      );

      return {
        id: row.id as string,
        slug: row.slug as string,
        title: row.title as string,
        category: row.category as string,
        starts_at: row.starts_at as string,
        city: (row.city as string) ?? "",
        state: (row.state as string) ?? "",
        is_online: Boolean(row.is_online),
        approval_status: row.approval_status as
          | "pending"
          | "approved"
          | "rejected",
        rejection_reason: (row.rejection_reason as string | null) ?? null,
        tickets_sold: activeTickets.length,
        net_revenue: activeTickets.reduce(
          (acc, t) => acc + Number(t.promoter_net || 0),
          0
        ),
      };
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/comunidade/eventos"
            className="text-xs font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
          >
            ← Voltar para Eventos Pet
          </Link>
          <h1 className="font-display mt-1 text-3xl font-extrabold text-[#5B1A7E]">
            Área do Promotor de Eventos
          </h1>
        </div>
      </div>

      <PromoterDashboardClient
        userId={user.id}
        defaultName={profile?.full_name ?? ""}
        initialPromoter={(promoterData as PromoterProfileRow | null) ?? null}
        initialEvents={events}
      />
    </div>
  );
}

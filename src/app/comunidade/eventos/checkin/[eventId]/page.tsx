import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  EventCheckinClient,
  type CheckinAttendeeRow,
} from "@/components/events/EventCheckinClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Check-in do Evento — AXPET",
};

export default async function EventCheckinPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/entrar?next=/comunidade/eventos/checkin/${eventId}`);
  }

  const { data: event } = await supabase
    .from("events")
    .select("id, title, starts_at, event_promoters(user_id)")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) {
    notFound();
  }

  const { data: ticketsData } = await supabase
    .from("event_tickets")
    .select(
      "id, attendee_name, qr_code_token, status, checked_in_at, event_ticket_lots(name)"
    )
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  const tickets: CheckinAttendeeRow[] = (ticketsData ?? []).map((row) => {
    const lot = row.event_ticket_lots as unknown as { name?: string } | null;
    return {
      id: row.id as string,
      attendee_name: row.attendee_name as string,
      lot_name: lot?.name ?? "Ingresso",
      qr_code_token: row.qr_code_token as string,
      status: row.status as CheckinAttendeeRow["status"],
      checked_in_at: (row.checked_in_at as string | null) ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <Link
          href="/comunidade/eventos/promotor"
          className="text-xs font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
        >
          ← Voltar para Área do Promotor
        </Link>
        <h1 className="font-display mt-1 text-3xl font-extrabold text-[#5B1A7E]">
          Check-in: {event.title}
        </h1>
      </div>

      <EventCheckinClient eventId={event.id} initialTickets={tickets} />
    </div>
  );
}

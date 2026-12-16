import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  MyTicketsClient,
  type MyTicketItem,
} from "@/components/events/MyTicketsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Meus Ingressos — AXPET",
};

export default async function MeusIngressosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar?next=/ingressos");
  }

  const { data } = await supabase
    .from("event_tickets")
    .select(
      "id, qr_code_token, attendee_name, buyer_total, status, checked_in_at, payment_id, event_ticket_lots(name), events(title, slug, starts_at, venue_name, city, state, is_online, online_url)"
    )
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  const tickets: MyTicketItem[] = (data ?? []).map((row) => {
    const lot = row.event_ticket_lots as unknown as { name?: string } | null;
    const ev = row.events as unknown as {
      title?: string;
      slug?: string;
      starts_at?: string;
      venue_name?: string;
      city?: string;
      state?: string;
      is_online?: boolean;
      online_url?: string | null;
    } | null;

    return {
      id: row.id as string,
      qr_code_token: row.qr_code_token as string,
      attendee_name: row.attendee_name as string,
      buyer_total: Number(row.buyer_total || 0),
      status: row.status as MyTicketItem["status"],
      checked_in_at: (row.checked_in_at as string | null) ?? null,
      payment_id: (row.payment_id as string | null) ?? null,
      lot_name: lot?.name ?? "Ingresso",
      event_title: ev?.title ?? "Evento AXPET",
      event_slug: ev?.slug ?? "",
      event_starts_at: ev?.starts_at ?? new Date().toISOString(),
      event_venue: [ev?.venue_name, ev?.city, ev?.state]
        .filter(Boolean)
        .join(" • "),
      event_is_online: Boolean(ev?.is_online),
      event_online_url: ev?.online_url ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
            Meus Ingressos
          </h1>
          <p className="mt-1 text-sm text-[#6E6A78]">
            Apresente o QR Code na entrada do evento para check-in instantâneo.
          </p>
        </div>
        <Link
          href="/comunidade/eventos"
          className="inline-flex h-10 items-center rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
        >
          Explorar Eventos Pet
        </Link>
      </div>

      <MyTicketsClient tickets={tickets} />
    </div>
  );
}

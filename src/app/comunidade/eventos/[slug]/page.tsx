import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, MapPin, User, Video } from "lucide-react";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  EventDetailClient,
  type PublicEventLot,
} from "@/components/events/EventDetailClient";
import type { EventFeeMode } from "@/lib/event-fees";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const [
    {
      data: { user },
    },
    { data: event },
    { data: settings },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("events")
      .select(
        "id, slug, title, description, category, cover_url, starts_at, ends_at, venue_name, address, city, state, is_online, online_url, approval_status, event_promoters(display_name), event_ticket_lots(id, name, price, quantity_total, quantity_sold, is_active, sort_order)"
      )
      .eq("slug", slug)
      .maybeSingle(),
    supabase
      .from("platform_settings")
      .select("event_fee_percent, event_fee_mode")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (!event) {
    notFound();
  }

  let defaultName = "";
  let defaultEmail = user?.email ?? "";
  if (user) {
    const adminClient = createAdminClient();
    const { data: prof } = await adminClient
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .maybeSingle();
    defaultName = prof?.full_name ?? "";
    defaultEmail = prof?.email ?? defaultEmail;
  }

  const promoter = event.event_promoters as unknown as {
    display_name?: string;
  } | null;

  const rawLots = (event.event_ticket_lots as unknown as Array<{
    id: string;
    name: string;
    price: number;
    quantity_total: number;
    quantity_sold: number;
    is_active: boolean;
    sort_order: number;
  }>) ?? [];

  const lots: PublicEventLot[] = rawLots
    .filter((l) => l.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((l) => ({
      id: l.id,
      name: l.name,
      price: Number(l.price || 0),
      quantity_total: Number(l.quantity_total || 0),
      quantity_sold: Number(l.quantity_sold || 0),
    }));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <Link
        href="/comunidade/eventos"
        className="inline-block text-xs font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
      >
        ← Voltar para Eventos Pet
      </Link>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <div className="overflow-hidden rounded-[2rem] bg-[#EFE6F7] shadow-sm">
            {event.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.cover_url}
                alt={event.title}
                className="max-h-80 w-full object-cover"
              />
            ) : (
              <div className="flex h-56 items-center justify-center text-[#5B1A7E]/40">
                <Calendar className="h-14 w-14" />
              </div>
            )}
          </div>

          <div className="card-axpet space-y-4 p-6">
            <span className="inline-block rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-extrabold text-[#5B1A7E]">
              {event.category}
            </span>
            <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
              {event.title}
            </h1>

            <div className="space-y-2 text-sm text-[#3D0F57]">
              <p className="flex items-center gap-2 font-bold">
                <Calendar className="h-4 w-4 text-[#FF7A00]" />
                {new Date(event.starts_at).toLocaleString("pt-BR", {
                  dateStyle: "full",
                  timeStyle: "short",
                })}
              </p>
              <p className="flex items-center gap-2">
                {event.is_online ? (
                  <>
                    <Video className="h-4 w-4 text-[#5B1A7E]" />
                    Evento Online (link liberado após inscrição)
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4 text-[#FF7A00]" />
                    {[event.venue_name, event.address, event.city, event.state]
                      .filter(Boolean)
                      .join(" • ")}
                  </>
                )}
              </p>
              {promoter?.display_name && (
                <p className="flex items-center gap-2 text-xs text-[#6E6A78]">
                  <User className="h-4 w-4 text-[#5B1A7E]" />
                  Organizado por <strong>{promoter.display_name}</strong>
                </p>
              )}
            </div>

            {event.description && (
              <div className="border-t border-[#5B1A7E]/10 pt-4">
                <h2 className="font-display text-base font-extrabold text-[#5B1A7E]">
                  Sobre o evento
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-[#4A4652]">
                  {event.description}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="sticky top-20">
            <EventDetailClient
              eventId={event.id}
              lots={lots}
              feePercent={Number(settings?.event_fee_percent ?? 10)}
              feeMode={(settings?.event_fee_mode ?? "add") as EventFeeMode}
              isLoggedIn={Boolean(user)}
              defaultName={defaultName}
              defaultEmail={defaultEmail}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

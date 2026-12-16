import Link from "next/link";
import { Calendar, MapPin, Plus, Ticket, Video } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyBRL } from "@/lib/utils";
import { EVENT_CATEGORIES } from "@/lib/event-fees";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Eventos Pet — Comunidade AXPET",
  description:
    "Encontros pet, feiras de adoção, palestras, cãominhadas e ingressos oficiais da Comunidade AXPET.",
};

export default async function ComunidadeEventosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const cat = (sp.cat ?? "").trim();

  const supabase = await createClient();
  let query = supabase
    .from("events")
    .select(
      "id, slug, title, description, category, cover_url, starts_at, venue_name, city, state, is_online, event_ticket_lots(price, quantity_total, quantity_sold, is_active)"
    )
    .eq("approval_status", "approved")
    .eq("is_published", true)
    .order("starts_at", { ascending: true })
    .limit(60);

  if (cat) {
    query = query.eq("category", cat);
  }
  if (q) {
    query = query.or(`title.ilike.%${q}%,city.ilike.%${q}%,venue_name.ilike.%${q}%`);
  }

  const { data: events } = await query;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-gradient-to-r from-[#5B1A7E] to-[#3D0F57] p-6 text-white sm:p-8">
        <div className="space-y-2">
          <Link
            href="/comunidade"
            className="inline-block text-xs font-bold text-[#FFB800] hover:underline"
          >
            ← Voltar para Comunidade Pet
          </Link>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
            Eventos Pet AXPET
          </h1>
          <p className="max-w-xl text-sm text-white/85">
            Encontros, feiras de adoção, workshops e cãominhadas com ingresso
            digital em QR Code.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/ingressos"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-5 text-xs font-extrabold text-white hover:bg-white/25"
          >
            <Ticket className="h-4 w-4 text-[#FFB800]" />
            Meus Ingressos
          </Link>
          <Link
            href="/comunidade/eventos/promotor"
            className="bg-brand-orange-gradient inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4" />
            Criar meu evento
          </Link>
        </div>
      </div>

      {/* Filtros */}
      <form
        method="GET"
        className="card-axpet flex flex-wrap items-center gap-3 p-4"
      >
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome do evento ou cidade..."
          className="h-10 min-w-[220px] flex-1 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
        />
        <select
          name="cat"
          defaultValue={cat}
          className="h-10 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-xs font-bold text-[#5B1A7E]"
        >
          <option value="">Todas as categorias</option>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="bg-brand-orange-gradient h-10 rounded-full px-5 text-xs font-extrabold text-white cursor-pointer"
        >
          Filtrar
        </button>
      </form>

      {/* Lista de Eventos */}
      {!events || events.length === 0 ? (
        <div className="card-axpet p-10 text-center space-y-3">
          <Calendar className="mx-auto h-10 w-10 text-[#FF7A00]" />
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Nenhum evento publicado com esses filtros ainda
          </h2>
          <p className="text-sm text-[#6E6A78]">
            Organiza eventos pet? Cadastre-se como promotor e publique seu
            evento na Comunidade AXPET!
          </p>
          <Link
            href="/comunidade/eventos/promotor"
            className="bg-brand-orange-gradient inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4" />
            Publicar primeiro evento
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => {
            const lots = (ev.event_ticket_lots as unknown as Array<{
              price: number;
              quantity_total: number;
              quantity_sold: number;
              is_active: boolean;
            }>) ?? [];
            const activeLots = lots.filter((l) => l.is_active);
            const minPrice = activeLots.length
              ? Math.min(...activeLots.map((l) => Number(l.price || 0)))
              : 0;

            return (
              <Link
                key={ev.id}
                href={`/comunidade/eventos/${ev.slug}`}
                className="card-axpet group flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
              >
                <div className="relative h-44 w-full bg-[#EFE6F7]">
                  {ev.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={ev.cover_url}
                      alt={ev.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#5B1A7E]/40">
                      <Calendar className="h-12 w-12" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-[#5B1A7E] shadow-sm">
                    {ev.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-3 p-5">
                  <div className="space-y-1.5">
                    <p className="text-xs font-extrabold text-[#FF7A00]">
                      {new Date(ev.starts_at).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <h2 className="font-display text-lg font-extrabold text-[#3D0F57] group-hover:text-[#5B1A7E]">
                      {ev.title}
                    </h2>
                    <p className="flex items-center gap-1.5 text-xs text-[#6E6A78]">
                      {ev.is_online ? (
                        <>
                          <Video className="h-3.5 w-3.5 text-[#5B1A7E]" />
                          Evento Online
                        </>
                      ) : (
                        <>
                          <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                          {ev.venue_name || ev.city}
                          {ev.city && ev.state ? ` • ${ev.city}/${ev.state}` : ""}
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#5B1A7E]/10 pt-3">
                    <span className="text-xs font-extrabold text-[#5B1A7E]">
                      {minPrice === 0
                        ? "Gratuito"
                        : `A partir de ${formatCurrencyBRL(minPrice)}`}
                    </span>
                    <span className="text-xs font-extrabold text-[#FF7A00]">
                      Ver ingressos →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

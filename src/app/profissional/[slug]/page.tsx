import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Briefcase,
  Building2,
  CalendarCheck,
  Clock,
  Home,
  MapPin,
  Phone,
  Star,
  Store,
  User,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import { DAY_NAMES } from "@/lib/days";
import { formatCurrencyBRL } from "@/lib/utils";
import {
  ProviderReviewsSection,
  type PublicReviewItem,
} from "@/components/reviews/ProviderReviewsSection";

export const dynamic = "force-dynamic";

export default async function ProfissionalPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const [{ data: provider }, currentUser] = await Promise.all([
    supabase
      .from("providers")
      .select(
        "id, user_id, type, business_name, slug, description, logo_url, cover_url, gallery_urls, whatsapp, address_zip, address_street, address_number, address_complement, address_neighborhood, address_city, address_state, serves_at_home, offers_local_delivery, local_delivery_fee, free_shipping_min_order, offers_express_delivery, express_delivery_fee, offers_pickup, approval_status, rating_avg, rating_count, loyalty_mode, cashback_percent, points_per_brl, club_discount_percent"
      )
      .eq("slug", slug)
      .maybeSingle(),
    getCurrentUserContext(),
  ]);

  if (!provider) {
    notFound();
  }

  const isOwner = currentUser?.userId === provider.user_id;

  const [servicesRes, availRes, staffRes, provCatsRes, reviewsRes] =
    await Promise.all([
      supabase
        .from("services")
        .select(
          "id, name, description, price, duration_minutes, serves_at_home, category_id"
        )
        .eq("provider_id", provider.id)
        .eq("is_active", true)
        .order("price", { ascending: true }),
      supabase
        .from("provider_availability")
        .select("day_of_week, start_time, end_time, is_active")
        .eq("provider_id", provider.id)
        .is("staff_id", null)
        .eq("is_active", true)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true }),
      provider.type === "company"
        ? supabase
            .from("provider_staff")
            .select("id, name, role_title, avatar_url")
            .eq("provider_id", provider.id)
            .eq("is_active", true)
        : Promise.resolve({ data: [] }),
      supabase
        .from("provider_categories")
        .select("categories(id, name)")
        .eq("provider_id", provider.id),
      supabase
        .from("reviews")
        .select(
          "id, rating, comment, provider_reply, replied_at, created_at, profiles!reviews_author_id_fkey(full_name)"
        )
        .eq("provider_id", provider.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const reviews: PublicReviewItem[] = (reviewsRes.data ?? []).map((r) => {
    const prof = r.profiles as unknown as { full_name: string } | null;
    return {
      id: r.id,
      author_name: prof?.full_name || "Tutor AXPET",
      rating: r.rating,
      comment: r.comment,
      provider_reply: r.provider_reply,
      replied_at: r.replied_at,
      created_at: r.created_at,
    };
  });

  const services = servicesRes.data ?? [];
  const availabilityRaw = availRes.data ?? [];
  const availabilityByDay = new Map<
    number,
    { start_time: string; end_time: string }[]
  >();
  for (const row of availabilityRaw) {
    const list = availabilityByDay.get(row.day_of_week) ?? [];
    list.push({
      start_time: String(row.start_time).slice(0, 5),
      end_time: String(row.end_time).slice(0, 5),
    });
    availabilityByDay.set(row.day_of_week, list);
  }
  const availability = Array.from(availabilityByDay.entries()).sort(
    (a, b) => a[0] - b[0]
  );
  const staff = staffRes.data ?? [];
  const categories = (provCatsRes.data ?? [])
    .map((row) => {
      const cat = row.categories as unknown as { id: string; name: string } | null;
      return cat;
    })
    .filter((c): c is { id: string; name: string } => Boolean(c));

  const fullAddress = [
    provider.address_street &&
      `${provider.address_street}${
        provider.address_number ? `, ${provider.address_number}` : ""
      }`,
    provider.address_neighborhood,
    provider.address_city &&
      `${provider.address_city}${
        provider.address_state ? ` - ${provider.address_state}` : ""
      }`,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      {provider.approval_status !== "approved" && (
        <div className="rounded-2xl border border-[#FFB800]/40 bg-[#FFF7E6] px-4 py-3 text-sm font-bold text-[#9A6B00]">
          Esta página ainda está com status{" "}
          <span className="uppercase">{provider.approval_status}</span> e só
          está visível para você (e para o Admin) até ser aprovada.
        </div>
      )}

      {/* Cabeçalho da página */}
      <section className="card-axpet overflow-hidden">
        <div className="bg-brand-purple-gradient relative z-0 h-44 sm:h-56">
          {provider.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={provider.cover_url}
              alt={`Capa de ${provider.business_name}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center opacity-20">
              <Store className="h-20 w-20 text-white" />
            </div>
          )}
        </div>

        <div className="relative z-10 px-6 pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="story-ring shrink-0 rounded-full p-1 shadow-md">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#EFE6F7] sm:h-28 sm:w-28">
                  {provider.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={provider.logo_url}
                      alt={provider.business_name}
                      className="h-full w-full object-cover"
                    />
                  ) : provider.type === "company" ? (
                    <Building2 className="h-10 w-10 text-[#FF7A00]" />
                  ) : (
                    <Briefcase className="h-10 w-10 text-[#FF7A00]" />
                  )}
                </div>
              </div>

              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#EFE6F7] px-3 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                    {provider.type === "company"
                      ? "Empresa Pet"
                      : "Profissional Autônomo"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D0F57]">
                    <Star className="h-4 w-4 fill-[#FFB800] text-[#FFB800]" />
                    {Number(provider.rating_avg || 0).toFixed(1)} (
                    {provider.rating_count} avaliações)
                  </span>
                </div>
                <h1 className="font-display mt-1 text-2xl leading-tight font-extrabold text-[#5B1A7E] sm:text-3xl">
                  {provider.business_name}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {isOwner && (
                <Link
                  href="/painel"
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                >
                  Gerenciar no Painel
                </Link>
              )}
              {services.length > 0 && (
                <Link
                  href={`/agendar/${provider.id}`}
                  className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(255,122,0,0.45)]"
                >
                  <CalendarCheck className="h-4 w-4" />
                  Agendar agora
                </Link>
              )}
            </div>
          </div>

          {/* Categorias e selos */}
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat.id}
                className="rounded-full bg-[#FFF3E0] px-3 py-1 text-xs font-bold text-[#FF7A00]"
              >
                {cat.name}
              </span>
            ))}
            {provider.serves_at_home && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#22A861]/15 px-3 py-1 text-xs font-bold text-[#22A861]">
                <Home className="h-3.5 w-3.5" />
                Atende em domicílio
              </span>
            )}
          </div>

          {provider.description && (
            <p className="mt-4 text-sm leading-relaxed text-[#2B2B33]">
              {provider.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-4 border-t border-[#5B1A7E]/10 pt-4 text-xs font-semibold text-[#6E6A78]">
            {fullAddress && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#FF7A00]" />
                {fullAddress}
              </span>
            )}
            {provider.whatsapp && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-[#FF7A00]" />
                {provider.whatsapp}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Conteúdo principal: Serviços + Horários/Equipe */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Lista de serviços */}
        <section className="space-y-4 lg:col-span-2">
          <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
            Serviços disponíveis ({services.length})
          </h2>

          {services.length === 0 ? (
            <div className="card-axpet p-6 text-sm text-[#6E6A78]">
              Nenhum serviço ativo cadastrado no momento.
            </div>
          ) : (
            <div className="space-y-3">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="card-axpet flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                      {srv.name}
                    </h3>
                    {srv.description && (
                      <p className="text-xs text-[#6E6A78]">
                        {srv.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold">
                      <span className="text-base text-[#FF7A00]">
                        {formatCurrencyBRL(Number(srv.price))}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#6E6A78]">
                        <Clock className="h-3.5 w-3.5 text-[#5B1A7E]" />
                        {srv.duration_minutes} min
                      </span>
                      {srv.serves_at_home && (
                        <span className="inline-flex items-center gap-1 text-[#22A861]">
                          <Home className="h-3.5 w-3.5" />
                          Domicílio
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/agendar/${provider.id}?servico=${srv.id}`}
                    className="bg-brand-orange-gradient inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.4)]"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    Agendar
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* Galeria de fotos */}
          {Array.isArray(provider.gallery_urls) &&
            provider.gallery_urls.length > 0 && (
              <div className="space-y-3 pt-2">
                <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
                  Fotos do espaço e atendimentos
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {provider.gallery_urls.map((url: string, i: number) => (
                    <div
                      key={url}
                      className="aspect-square overflow-hidden rounded-2xl border border-[#5B1A7E]/10 bg-white"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Foto ${i + 1} de ${provider.business_name}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          {/* Avaliações reais de clientes */}
          <ProviderReviewsSection
            reviews={reviews}
            isProviderOwner={isOwner}
          />
        </section>

        {/* Barra lateral: Horários e Equipe */}
        <aside className="space-y-5">
          <div className="card-axpet p-5">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[#5B1A7E]">
              <Clock className="h-5 w-5 text-[#FF7A00]" />
              Horários de atendimento
            </h2>
            {availability.length === 0 ? (
              <p className="mt-3 text-xs text-[#6E6A78]">
                Horários ainda não informados.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {availability.map(([dow, shifts]) => (
                  <li
                    key={dow}
                    className="flex items-start justify-between gap-2 border-b border-[#5B1A7E]/10 pb-1.5 last:border-0"
                  >
                    <span className="font-bold text-[#3D0F57]">
                      {DAY_NAMES[dow]}
                    </span>
                    <span className="text-right font-semibold text-[#6E6A78]">
                      {shifts
                        .map((s) => `${s.start_time} – ${s.end_time}`)
                        .join(" e ")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {staff.length > 0 && (
            <div className="card-axpet p-5">
              <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[#5B1A7E]">
                <Users className="h-5 w-5 text-[#FF7A00]" />
                Nossa equipe
              </h2>
              <ul className="mt-3 space-y-2.5">
                {staff.map((m) => (
                  <li key={m.id} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E]">
                      <User className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#5B1A7E]">
                        {m.name}
                      </p>
                      <p className="truncate text-xs text-[#6E6A78]">
                        {m.role_title || "Atendimento"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

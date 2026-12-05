import Link from "next/link";
import {
  CalendarCheck,
  HeartHandshake,
  MapPin,
  MessageCircleHeart,
  PawPrint,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const AREAS = [
  {
    title: "Rede Social Pet",
    description: "Perfis de pets, feed, stories e reels",
    href: "/feed",
    icon: PawPrint,
  },
  {
    title: "E-commerce Pet",
    description: "Produtos das empresas da plataforma",
    href: "/loja",
    icon: ShoppingBag,
  },
  {
    title: "Serviços e Agendamentos",
    description: "Encontre e agende profissionais",
    href: "/servicos",
    icon: CalendarCheck,
  },
  {
    title: "Petshops e Clínicas",
    description: "Páginas oficiais com serviços e loja",
    href: "/servicos?tipo=company",
    icon: Store,
  },
  {
    title: "Comunidade Pet",
    description: "Conexão real entre tutores e pets",
    href: "/feed",
    icon: Users,
  },
];

export default async function HomePage() {
  type ProviderCard = {
    id: string;
    slug: string;
    type: string;
    business_name: string;
    description: string | null;
    address_neighborhood: string | null;
    address_city: string | null;
    rating_avg: number;
    rating_count: number;
    serves_at_home: boolean;
  };

  let featuredProviders: ProviderCard[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("providers")
        .select(
          "id, slug, type, business_name, description, address_neighborhood, address_city, rating_avg, rating_count, serves_at_home"
        )
        .eq("approval_status", "approved")
        .order("rating_avg", { ascending: false })
        .limit(4);
      featuredProviders = (data as ProviderCard[] | null) ?? [];
    } catch {
      featuredProviders = [];
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:py-8">
      {/* Banner principal */}
      <section className="bg-brand-purple-gradient relative overflow-hidden rounded-[24px] px-6 py-10 text-white shadow-[0_14px_32px_-8px_rgba(91,26,126,0.28)] sm:px-10 sm:py-14">
        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold tracking-wide uppercase">
            <Sparkles className="h-4 w-4 text-[#FFB800]" />
            AXPET — Rede Social Pet
          </span>
          <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-5xl">
            Conectando tutores, pets, empresas e serviços{" "}
            <span className="text-[#FFB800]">em um só lugar!</span>
          </h1>
          <p className="text-base text-white/90 sm:text-lg">
            Cadastre seus pets, descubra profissionais avaliados perto de você,
            agende serviços e aproveite uma comunidade apaixonada por animais.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/servicos"
              className="bg-brand-orange-gradient inline-flex h-12 items-center gap-2 rounded-full px-6 text-base font-bold text-white shadow-[0_8px_20px_-4px_rgba(255,122,0,0.5)] transition-transform hover:-translate-y-0.5"
            >
              <CalendarCheck className="h-5 w-5" />
              Buscar serviços
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-bold text-[#5B1A7E] transition-transform hover:-translate-y-0.5"
            >
              Criar conta grátis
            </Link>
          </div>
        </div>
      </section>

      {/* Atalhos das 5 áreas */}
      <section aria-labelledby="areas-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="areas-heading"
            className="font-display text-2xl font-extrabold text-[#5B1A7E]"
          >
            Tudo o que o seu pet precisa
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {AREAS.map((area) => {
            const Icon = area.icon;
            return (
              <Link
                key={area.title}
                href={area.href}
                className="card-axpet group flex flex-col items-start gap-3 p-5 transition-all hover:-translate-y-1 hover:shadow-[0_14px_32px_-8px_rgba(91,26,126,0.18)]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#FF7A00] transition-transform group-hover:scale-105">
                  <Icon className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="font-display text-base leading-snug font-bold text-[#5B1A7E]">
                    {area.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6E6A78]">
                    {area.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Serviços perto de você (dados reais do Supabase) */}
      <section aria-labelledby="providers-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="providers-heading"
            className="font-display text-2xl font-extrabold text-[#5B1A7E]"
          >
            Serviços perto de você
          </h2>
          <Link
            href="/servicos"
            className="text-sm font-bold text-[#FF7A00] hover:underline"
          >
            Ver todos
          </Link>
        </div>

        {featuredProviders.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProviders.map((prov) => (
              <div
                key={prov.id}
                className="card-axpet flex flex-col justify-between p-5 transition-all hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EFE6F7] px-3 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                      {prov.type === "company" ? "Empresa" : "Profissional"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D0F57]">
                      <Star className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                      {Number(prov.rating_avg || 0).toFixed(1)} ({prov.rating_count})
                    </span>
                  </div>
                  <h3 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
                    {prov.business_name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#6E6A78]">
                    {prov.description || "Atendimento dedicado para o seu pet."}
                  </p>
                  <p className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#6E6A78]">
                    <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                    {[prov.address_neighborhood, prov.address_city]
                      .filter(Boolean)
                      .join(", ") || "Brasil"}
                  </p>
                </div>

                <Link
                  href={`/profissional/${prov.slug}`}
                  className="bg-brand-orange-gradient mt-4 inline-flex h-10 w-full items-center justify-center rounded-full text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.4)]"
                >
                  Agendar
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="card-axpet flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <p className="text-sm text-[#6E6A78]">
              Ainda não há profissionais aprovados na sua região. Cadastre seu
              negócio pet!
            </p>
            <Link
              href="/cadastro"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-sm font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
            >
              Sou profissional ou empresa
            </Link>
          </div>
        )}
      </section>

      {/* Faixa Caramelo IA */}
      <section className="card-axpet flex flex-col items-start justify-between gap-6 border-2 border-[#FFB800]/30 bg-gradient-to-r from-[#EFE6F7]/70 via-white to-[#FFF7E6] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-start gap-4">
          <span className="bg-brand-orange-gradient flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-[0_8px_20px_-4px_rgba(255,122,0,0.45)]">
            <MessageCircleHeart className="h-7 w-7" />
          </span>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB800]/20 px-3 py-0.5 text-xs font-bold text-[#5B1A7E]">
              <HeartHandshake className="h-3.5 w-3.5 text-[#FF7A00]" />
              Assistente Virtual
            </span>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-[#5B1A7E]">
              Conheça o Caramelo IA
            </h2>
            <p className="mt-1 max-w-xl text-sm text-[#6E6A78]">
              Nosso mascote ajuda você a encontrar serviços perto de casa,
              escolher produtos e tirar dúvidas sobre cuidados básicos com seu
              pet.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import {
  Briefcase,
  Building2,
  CalendarCheck,
  HeartHandshake,
  Home,
  MapPin,
  PawPrint,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth";
import { formatCurrencyBRL } from "@/lib/utils";
import { SPECIES_LABELS } from "@/lib/pet-labels";
import {
  HomeBannerCarousel,
  type HomeBannerItem,
} from "@/components/home/HomeBannerCarousel";
import { StoriesBar, type StoryItem } from "@/components/social/StoriesBar";
import { OpenCarameloButton } from "@/components/caramelo/OpenCarameloButton";
import { PwaInstallBanner } from "@/components/pwa/PwaInstallBanner";

export const dynamic = "force-dynamic";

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
    description: "Doações, achados e perdidos, anúncios e dicas",
    href: "/comunidade",
    icon: Users,
  },
];

export default async function HomePage() {
  const currentUser = await getCurrentUserContext();
  type ProviderCard = {
    id: string;
    slug: string;
    type: string;
    business_name: string;
    description: string | null;
    logo_url: string | null;
    address_neighborhood: string | null;
    address_city: string | null;
    rating_avg: number;
    rating_count: number;
    serves_at_home: boolean;
    minPrice: number | null;
  };

  type PetCard = {
    id: string;
    name: string;
    species: string;
    breed: string | null;
    age_label: string | null;
    avatar_url: string | null;
  };

  let banners: HomeBannerItem[] = [];
  let featuredProviders: ProviderCard[] = [];
  let communityPets: PetCard[] = [];
  let activeStories: StoryItem[] = [];
  let carameloWelcome =
    "Nosso mascote ajuda você a encontrar serviços perto de casa, escolher produtos e tirar dúvidas sobre cuidados básicos com seu pet.";

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const [bannersRes, provRes, servicesRes, petsRes, settingsRes, storiesRes] =
        await Promise.all([
          supabase
            .from("home_banners")
            .select("id, title, subtitle, image_url, link_url")
            .eq("is_active", true)
            .order("sort_order", { ascending: true }),
          supabase
            .from("providers")
            .select(
              "id, slug, type, business_name, description, logo_url, address_neighborhood, address_city, rating_avg, rating_count, serves_at_home"
            )
            .eq("approval_status", "approved")
            .order("rating_avg", { ascending: false })
            .limit(4),
          supabase
            .from("services")
            .select("provider_id, price")
            .eq("is_active", true),
          supabase
            .from("pets")
            .select("id, name, species, breed, age_label, avatar_url")
            .order("created_at", { ascending: false })
            .limit(8),
          supabase
            .from("platform_settings")
            .select("caramelo_welcome_message")
            .eq("id", 1)
            .maybeSingle(),
          supabase
            .from("stories")
            .select(
              "id, media_url, media_type, caption, created_at, pets(id, name, avatar_url), providers(id, business_name, slug, logo_url)"
            )
            .order("created_at", { ascending: false })
            .limit(15),
        ]);

      activeStories = (storiesRes.data ?? []).map((row) => {
        const pet = row.pets as unknown as {
          id: string;
          name: string;
          avatar_url: string | null;
        } | null;
        const prov = row.providers as unknown as {
          id: string;
          business_name: string;
          slug: string;
          logo_url: string | null;
        } | null;
        return {
          id: row.id,
          authorName: pet?.name ?? prov?.business_name ?? "AXPET",
          authorHref: pet
            ? `/pet/${pet.id}`
            : prov
            ? `/profissional/${prov.slug}`
            : "/feed",
          authorAvatar: pet?.avatar_url ?? prov?.logo_url ?? null,
          authorKind: pet ? "pet" : "provider",
          mediaUrl: row.media_url,
          mediaType: (row.media_type as "image" | "video") || "image",
          caption: row.caption,
          createdAt: row.created_at,
        };
      });

      banners = (bannersRes.data as HomeBannerItem[] | null) ?? [];

      const minPriceMap = new Map<string, number>();
      for (const s of servicesRes.data ?? []) {
        const current = minPriceMap.get(s.provider_id);
        const price = Number(s.price);
        if (current === undefined || price < current) {
          minPriceMap.set(s.provider_id, price);
        }
      }

      featuredProviders = (provRes.data ?? []).map((p) => ({
        ...p,
        minPrice: minPriceMap.get(p.id) ?? null,
      }));
      communityPets = (petsRes.data as PetCard[] | null) ?? [];

      if (settingsRes.data?.caramelo_welcome_message) {
        carameloWelcome = settingsRes.data.caramelo_welcome_message;
      }
    } catch {
      // mantém listas vazias em caso de erro temporário
    }
  }

  // Barra de stories (pets + profissionais/empresas reais)
  const storyItems = [
    ...communityPets.map((pet) => ({
      id: `pet-${pet.id}`,
      name: pet.name,
      href: `/pet/${pet.id}`,
      imageUrl: pet.avatar_url,
      kind: "pet" as const,
    })),
    ...featuredProviders.map((prov) => ({
      id: `prov-${prov.id}`,
      name: prov.business_name,
      href: `/profissional/${prov.slug}`,
      imageUrl: prov.logo_url,
      kind: "provider" as const,
    })),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-5 sm:py-8">
      {/* Banner PWA — aparece na Home apenas para usuário logado em celular/tablet que ainda não instalou o atalho */}
      <PwaInstallBanner isLoggedIn={Boolean(currentUser)} />

      {/* 1. Barra de Stories (abre visualizador em tela cheia quando há stories ativos) */}
      {activeStories.length > 0 ? (
        <StoriesBar stories={activeStories} showAddButton />
      ) : (
        storyItems.length > 0 && (
          <section aria-label="Perfis e destaques" className="overflow-x-auto pb-1">
            <div className="flex items-center gap-4">
              {storyItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center"
                >
                  <div className="story-ring rounded-full p-[3px] transition-transform group-hover:scale-105">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#EFE6F7]">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : item.kind === "pet" ? (
                        <PawPrint className="h-7 w-7 text-[#FF7A00]" />
                      ) : (
                        <Store className="h-7 w-7 text-[#5B1A7E]" />
                      )}
                    </div>
                  </div>
                  <span className="w-full truncate text-xs font-bold text-[#3D0F57]">
                    {item.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )
      )}

      {/* 2. Banners dinâmicos do Admin ou Hero oficial */}
      {banners.length > 0 ? (
        <HomeBannerCarousel banners={banners} />
      ) : (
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
              Cadastre seus pets, descubra profissionais avaliados perto de
              você, agende serviços e aproveite uma comunidade apaixonada por
              animais.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/servicos"
                className="bg-brand-orange-gradient inline-flex h-12 items-center gap-2 rounded-full px-6 text-base font-bold text-white shadow-[0_8px_20px_-4px_rgba(255,122,0,0.5)]"
              >
                <CalendarCheck className="h-5 w-5" />
                Buscar serviços
              </Link>
              <Link
                href="/cadastro"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-bold text-[#5B1A7E]"
              >
                Criar conta grátis
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 3. Atalhos das 5 áreas */}
      <section aria-labelledby="areas-heading" className="space-y-4">
        <h2
          id="areas-heading"
          className="font-display text-2xl font-extrabold text-[#5B1A7E]"
        >
          Tudo o que o seu pet precisa
        </h2>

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

      {/* 4. Serviços perto de você */}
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
            Ver todos e mapa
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
                  <div className="flex items-center gap-3">
                    <div className="story-ring shrink-0 rounded-full p-0.5">
                      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                        {prov.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prov.logo_url}
                            alt={prov.business_name}
                            className="h-full w-full object-cover"
                          />
                        ) : prov.type === "company" ? (
                          <Building2 className="h-5 w-5 text-[#FF7A00]" />
                        ) : (
                          <Briefcase className="h-5 w-5 text-[#FF7A00]" />
                        )}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D0F57]">
                        <Star className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                        {Number(prov.rating_avg || 0).toFixed(1)} (
                        {prov.rating_count})
                      </span>
                      <Link
                        href={`/profissional/${prov.slug}`}
                        className="font-display block truncate text-base font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
                      >
                        {prov.business_name}
                      </Link>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs text-[#6E6A78]">
                    {prov.description || "Atendimento dedicado para o seu pet."}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6E6A78]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                      {[prov.address_neighborhood, prov.address_city]
                        .filter(Boolean)
                        .join(", ") || "Brasil"}
                    </span>
                    {prov.serves_at_home && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#22A861]/15 px-2 py-0.5 text-[10px] font-bold text-[#22A861]">
                        <Home className="h-3 w-3" />
                        Domicílio
                      </span>
                    )}
                  </div>

                  {prov.minPrice !== null && (
                    <p className="mt-2 text-xs font-bold text-[#FF7A00]">
                      A partir de {formatCurrencyBRL(prov.minPrice)}
                    </p>
                  )}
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

      {/* 5. Pets da Comunidade */}
      {communityPets.length > 0 && (
        <section aria-labelledby="pets-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="pets-heading"
              className="font-display text-2xl font-extrabold text-[#5B1A7E]"
            >
              Pets da comunidade AXPET
            </h2>
            <Link
              href="/perfil/pets/novo"
              className="text-sm font-bold text-[#FF7A00] hover:underline"
            >
              Cadastrar meu pet
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {communityPets.slice(0, 4).map((pet) => (
              <Link
                key={pet.id}
                href={`/pet/${pet.id}`}
                className="card-axpet group flex items-center gap-3 p-4 transition-transform hover:-translate-y-1"
              >
                <div className="story-ring shrink-0 rounded-full p-0.5">
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                    {pet.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pet.avatar_url}
                        alt={pet.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <PawPrint className="h-6 w-6 text-[#FF7A00]" />
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-display truncate text-base font-extrabold text-[#5B1A7E] group-hover:text-[#FF7A00]">
                    {pet.name}
                  </p>
                  <p className="truncate text-xs text-[#6E6A78]">
                    {SPECIES_LABELS[pet.species] ?? pet.species}
                    {pet.breed ? ` • ${pet.breed}` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. Faixa Caramelo IA */}
      <section className="card-axpet flex flex-col items-center justify-between gap-6 border-2 border-[#FFB800]/40 bg-gradient-to-r from-[#EFE6F7]/80 via-white to-[#FFF7E6] p-6 sm:flex-row sm:p-8">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
          <div className="story-ring shrink-0 rounded-3xl p-1 shadow-[0_12px_28px_-6px_rgba(91,26,126,0.28)]">
            <div className="h-32 w-32 overflow-hidden rounded-[20px] bg-white sm:h-40 sm:w-40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/caramelo-ia.jpg"
                alt="Caramelo IA — Mascote e Assistente Virtual da AxPet"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5B1A7E] px-3.5 py-1 text-xs font-bold text-white">
              <HeartHandshake className="h-3.5 w-3.5 text-[#FFB800]" />
              Assistente Virtual da AxPet
            </span>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-[#5B1A7E] sm:text-3xl">
              Conheça o <span className="text-[#FF7A00]">Caramelo IA</span>
            </h2>
            <p className="mt-1 max-w-xl text-sm text-[#6E6A78]">
              {carameloWelcome}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {[
                "Tira dúvidas",
                "Ajuda nos agendamentos",
                "Serviços perto de você",
                "Indica produtos pet",
              ].map((perk) => (
                <span
                  key={perk}
                  className="rounded-full border border-[#FF7A00]/25 bg-white px-3 py-1 text-xs font-bold text-[#5B1A7E]"
                >
                  {perk}
                </span>
              ))}
            </div>
            <OpenCarameloButton />
          </div>
        </div>
      </section>
    </div>
  );
}

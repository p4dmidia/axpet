import Link from "next/link";
import {
  CalendarCheck,
  HeartHandshake,
  MessageCircleHeart,
  PawPrint,
  ShoppingBag,
  Sparkles,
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
  let supabaseConnected = false;
  let categoriesCount = 0;
  let providersCount = 0;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const [catRes, provRes] = await Promise.all([
        supabase
          .from("categories")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true),
        supabase
          .from("providers")
          .select("id", { count: "exact", head: true })
          .eq("approval_status", "approved"),
      ]);
      if (!catRes.error && !provRes.error) {
        supabaseConnected = true;
        categoriesCount = catRes.count ?? 0;
        providersCount = provRes.count ?? 0;
      }
    } catch {
      supabaseConnected = false;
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

      {/* Status real do banco de dados */}
      <section className="card-axpet p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
              Base de dados conectada
            </h2>
            {supabaseConnected ? (
              <p className="text-sm text-[#22A861] font-semibold">
                Supabase conectado com dados reais: {categoriesCount} categorias
                ativas e {providersCount} profissionais/empresas aprovados.
              </p>
            ) : (
              <p className="text-sm text-[#6E6A78]">
                Aguardando configuração do banco Supabase (Etapa 1.2) para exibir
                serviços, profissionais e banners reais aqui.
              </p>
            )}
          </div>
          <Link
            href="/cadastro"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#EFE6F7] px-5 text-sm font-bold text-[#5B1A7E] transition-colors hover:bg-[#5B1A7E] hover:text-white"
          >
            Sou profissional ou empresa
          </Link>
        </div>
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

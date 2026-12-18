"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Compass,
  ExternalLink,
  Headset,
  HelpCircle,
  LogOut,
  MessageSquare,
  PawPrint,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Ticket,
  User,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PwaHeaderInstallButton } from "@/components/pwa/PwaHeaderInstallButton";

export interface HeaderUser {
  fullName: string;
  email: string;
  isProvider: boolean;
  isAdmin: boolean;
  unreadNotifications?: number;
}

export function Header({
  user,
  telepetUrl = "",
  revistaUrl = "",
}: {
  user: HeaderUser | null;
  telepetUrl?: string;
  revistaUrl?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportMenuOpen, setSupportMenuOpen] = useState(false);

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/servicos");
      return;
    }
    router.push(`/servicos?q=${encodeURIComponent(trimmed)}`);
  }

  async function handleLogout() {
    setMenuOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const firstName = user
    ? (user.fullName || user.email).split(" ")[0]
    : "";

  return (
    <header className="sticky top-0 z-40 border-b border-[#5B1A7E]/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="flex shrink-0 items-center transition-transform hover:scale-[1.02]"
          aria-label="AXPET Início"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-axpet.jpg"
            alt="AXPET — Rede Social Pet"
            className="h-12 w-auto object-contain mix-blend-multiply sm:h-14"
          />
        </Link>

        <form
          onSubmit={handleSearch}
          className="hidden max-w-md flex-1 items-center md:flex"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#FF7A00]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar serviços, produtos ou pets..."
              className="h-11 w-full rounded-full border border-[#5B1A7E]/15 bg-[#FBF8FD] pr-4 pl-11 text-sm text-[#2B2B33] placeholder:text-[#6E6A78] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        <nav className="relative flex items-center gap-1.5 sm:gap-2">
          {telepetUrl && (
            <a
              href={telepetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-full bg-[#22A861]/12 px-3 text-xs font-extrabold text-[#197A46] transition-colors hover:bg-[#22A861] hover:text-white lg:inline-flex"
            >
              <Stethoscope className="h-3.5 w-3.5" />
              TelePet
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
          )}
          {revistaUrl && (
            <a
              href={revistaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3 text-xs font-extrabold text-[#5B1A7E] transition-colors hover:bg-[#5B1A7E] hover:text-white lg:inline-flex"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#FF7A00]" />
              Revista
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
          )}
          <PwaHeaderInstallButton variant="pill" />

          {/* Botão de Suporte e Ajuda no topo da tela (Tour + Biblioteca de Ajuda + Fale Conosco) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSupportMenuOpen((prev) => !prev);
                setMenuOpen(false);
              }}
              aria-label="Suporte, Tour e Biblioteca de Ajuda"
              title="Suporte, Tour e Biblioteca de Ajuda"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#5B1A7E] transition-colors hover:bg-[#EFE6F7] cursor-pointer"
            >
              <Headset className="h-5 w-5" />
            </button>

            {supportMenuOpen && (
              <div className="card-axpet absolute right-0 mt-2 w-60 p-2 shadow-lg">
                <p className="px-3 py-1.5 text-[10px] font-extrabold tracking-wide text-[#6E6A78] uppercase">
                  Suporte &amp; Ajuda
                </p>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSupportMenuOpen(false);
                      window.dispatchEvent(new Event("axpet:start-tour"));
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7] cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-[#FF7A00]" />
                    Fazer Tour Guiado
                  </button>
                ) : (
                  <Link
                    href="/entrar"
                    onClick={() => setSupportMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <Compass className="h-4 w-4 text-[#FF7A00]" />
                    Entrar para fazer Tour
                  </Link>
                )}
                <Link
                  href="/ajuda"
                  onClick={() => setSupportMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                >
                  <BookOpen className="h-4 w-4 text-[#5B1A7E]" />
                  Biblioteca de Ajuda
                </Link>
                <Link
                  href="/contato"
                  onClick={() => setSupportMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                >
                  <MessageSquare className="h-4 w-4 text-[#22A861]" />
                  Fale Conosco e Sugestões
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/notificacoes"
            aria-label={
              user?.unreadNotifications
                ? `Notificações (${user.unreadNotifications} não lidas)`
                : "Notificações"
            }
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#5B1A7E] transition-colors hover:bg-[#EFE6F7]"
          >
            <Bell className="h-5 w-5" />
            {user && (user.unreadNotifications ?? 0) > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF7A00] px-1 text-[10px] leading-none font-extrabold text-white shadow-sm">
                {(user.unreadNotifications ?? 0) > 9
                  ? "9+"
                  : user.unreadNotifications}
              </span>
            )}
          </Link>
          <Link
            href="/carrinho"
            aria-label="Carrinho"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5B1A7E] transition-colors hover:bg-[#EFE6F7]"
          >
            <ShoppingBag className="h-5 w-5" />
          </Link>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((prev) => !prev);
                  setSupportMenuOpen(false);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#5B1A7E]/20 bg-[#EFE6F7] px-3.5 text-sm font-bold text-[#5B1A7E] transition-colors hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
              >
                <User className="h-4 w-4" />
                <span className="max-w-[100px] truncate">{firstName}</span>
              </button>

              {menuOpen && (
                <div className="card-axpet absolute right-0 mt-2 w-56 p-2 shadow-lg">
                  <Link
                    href="/perfil"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <User className="h-4 w-4 text-[#FF7A00]" />
                    Meu Perfil
                  </Link>
                  <Link
                    href="/perfil/pets"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <PawPrint className="h-4 w-4 text-[#FF7A00]" />
                    Meus Pets
                  </Link>
                  <Link
                    href="/pedidos"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <ShoppingBag className="h-4 w-4 text-[#FF7A00]" />
                    Meus Pedidos
                  </Link>
                  <Link
                    href="/assinaturas"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <RefreshCw className="h-4 w-4 text-[#22A861]" />
                    Minhas Assinaturas
                  </Link>
                  <Link
                    href="/ingressos"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <Ticket className="h-4 w-4 text-[#FF7A00]" />
                    Meus Ingressos
                  </Link>
                  <Link
                    href="/carteira"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <Wallet className="h-4 w-4 text-[#22A861]" />
                    Carteira e Clube
                  </Link>
                  {user.isProvider && (
                    <Link
                      href="/painel"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                    >
                      <Briefcase className="h-4 w-4 text-[#FF7A00]" />
                      Painel Profissional
                    </Link>
                  )}
                  {user.isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#5B1A7E]" />
                      Painel Admin
                    </Link>
                  )}
                  <Link
                    href="/parceiros"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <Award className="h-4 w-4 text-[#FF7A00]" />
                    Seja um Parceiro
                  </Link>
                  <Link
                    href="/ajuda"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7]"
                  >
                    <HelpCircle className="h-4 w-4 text-[#FF7A00]" />
                    Central de Ajuda
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      window.dispatchEvent(new Event("axpet:start-tour"));
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-bold text-[#3D0F57] hover:bg-[#EFE6F7] cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-[#FF7A00]" />
                    Tour guiado
                  </button>
                  <PwaHeaderInstallButton
                    variant="menu"
                    onAfterClick={() => setMenuOpen(false)}
                  />
                  {telepetUrl && (
                    <a
                      href={telepetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#197A46] hover:bg-[#22A861]/10"
                    >
                      <span className="flex items-center gap-2.5">
                        <Stethoscope className="h-4 w-4" />
                        TelePet
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                    </a>
                  )}
                  {revistaUrl && (
                    <a
                      href={revistaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
                    >
                      <span className="flex items-center gap-2.5">
                        <BookOpen className="h-4 w-4 text-[#FF7A00]" />
                        Revista Online
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                    </a>
                  )}
                  <hr className="my-1.5 border-[#5B1A7E]/10" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-bold text-[#E5484D] hover:bg-[#E5484D]/10 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/entrar"
              className="bg-brand-orange-gradient inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.45)] transition-transform hover:-translate-y-0.5"
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Entrar</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

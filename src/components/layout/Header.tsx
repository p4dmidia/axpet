"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bell, PawPrint, Search, ShoppingBag, User } from "lucide-react";

export function Header() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/servicos");
      return;
    }
    router.push(`/servicos?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#5B1A7E]/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 transition-transform hover:scale-[1.02]"
          aria-label="AXPET Início"
        >
          <span className="bg-brand-orange-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.45)]">
            <PawPrint className="h-6 w-6" />
          </span>
          <div className="leading-none">
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#5B1A7E]">
              AX<span className="text-[#FF7A00]">PET</span>
            </span>
            <span className="block text-[10px] font-bold tracking-wide text-[#6E6A78]">
              REDE SOCIAL PET
            </span>
          </div>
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

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/notificacoes"
            aria-label="Notificações"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5B1A7E] transition-colors hover:bg-[#EFE6F7]"
          >
            <Bell className="h-5 w-5" />
          </Link>
          <Link
            href="/carrinho"
            aria-label="Carrinho"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5B1A7E] transition-colors hover:bg-[#EFE6F7]"
          >
            <ShoppingBag className="h-5 w-5" />
          </Link>
          <Link
            href="/entrar"
            className="bg-brand-orange-gradient inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold text-white shadow-[0_6px_16px_-4px_rgba(255,122,0,0.45)] transition-transform hover:-translate-y-0.5"
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">Entrar</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

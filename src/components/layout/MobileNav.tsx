"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Home, Plus, Search, User } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/servicos", label: "Buscar", icon: Search },
  { href: "/postar", label: "Postar", icon: Plus, featured: true },
  { href: "/agenda", label: "Agenda", icon: Calendar },
  { href: "/perfil", label: "Perfil", icon: User },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Menu principal mobile"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#5B1A7E]/10 bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname?.startsWith(item.href);

          if (item.featured) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className="flex flex-col items-center justify-center"
              >
                <span className="bg-brand-orange-gradient -mt-6 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#FBF8FD] text-white shadow-[0_8px_20px_-4px_rgba(255,122,0,0.55)]">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="mt-0.5 text-[10px] font-bold text-[#FF7A00]">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition-colors",
                active ? "text-[#FF7A00]" : "text-[#6E6A78] hover:text-[#5B1A7E]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

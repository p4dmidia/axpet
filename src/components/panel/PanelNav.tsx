"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Calendar,
  Clock,
  ExternalLink,
  LayoutDashboard,
  Megaphone,
  Package,
  ShoppingBag,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function PanelNav({
  providerType,
  slug,
}: {
  providerType: "professional" | "company";
  slug: string;
}) {
  const pathname = usePathname();

  const items = [
    { href: "/painel", label: "Resumo", icon: LayoutDashboard, exact: true },
    { href: "/painel/agenda", label: "Agenda", icon: Calendar },
    { href: "/painel/servicos", label: "Serviços", icon: Briefcase },
    { href: "/painel/horarios", label: "Horários", icon: Clock },
    ...(providerType === "company"
      ? [
          { href: "/painel/produtos", label: "Produtos", icon: Package },
          { href: "/painel/pedidos", label: "Pedidos", icon: ShoppingBag },
          { href: "/painel/equipe", label: "Equipe", icon: Users },
        ]
      : []),
    { href: "/painel/financeiro", label: "Financeiro", icon: Wallet },
    { href: "/painel/anuncios", label: "Anúncios", icon: Megaphone },
    { href: "/painel/perfil", label: "Minha Página", icon: Store },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav
        aria-label="Menu do painel profissional"
        className="flex flex-wrap gap-2"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-bold transition-colors",
                active
                  ? "bg-[#5B1A7E] text-white shadow-sm"
                  : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Link
        href={`/profissional/${slug}`}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        Ver página pública
      </Link>
    </div>
  );
}

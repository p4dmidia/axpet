"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  Bot,
  Calendar,
  CheckSquare,
  Flag,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  MessageSquareHeart,
  Settings,
  ShieldAlert,
  Tags,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminNav({
  pendingCount,
  openReportsCount = 0,
  pendingCommunityCount = 0,
  openSupportCount = 0,
  pendingPartnersCount = 0,
  pendingEventsCount = 0,
}: {
  pendingCount: number;
  openReportsCount?: number;
  pendingCommunityCount?: number;
  openSupportCount?: number;
  pendingPartnersCount?: number;
  pendingEventsCount?: number;
}) {
  const pathname = usePathname();

  const items = [
    { href: "/admin", label: "Visão Geral", icon: LayoutDashboard, exact: true },
    {
      href: "/admin/aprovacoes",
      label: "Aprovações",
      icon: CheckSquare,
      badge: pendingCount,
    },
    {
      href: "/admin/parceiros",
      label: "Parceiros",
      icon: Award,
      badge: pendingPartnersCount,
    },
    {
      href: "/admin/eventos",
      label: "Eventos",
      icon: Calendar,
      badge: pendingEventsCount,
    },
    { href: "/admin/usuarios", label: "Usuários", icon: Users },
    { href: "/admin/categorias", label: "Categorias", icon: Tags },
    {
      href: "/admin/comunidade",
      label: "Comunidade",
      icon: MessageSquareHeart,
      badge: pendingCommunityCount,
    },
    {
      href: "/admin/denuncias",
      label: "Denúncias",
      icon: Flag,
      badge: openReportsCount,
    },
    {
      href: "/admin/suporte",
      label: "Fale Conosco",
      icon: HelpCircle,
      badge: openSupportCount,
    },
    { href: "/admin/relatorios", label: "Relatórios", icon: BarChart3 },
    { href: "/admin/anuncios", label: "Anúncios", icon: Megaphone },
    { href: "/admin/caramelo", label: "Caramelo IA", icon: Bot },
    { href: "/admin/caramelo-admin", label: "Caramelo Admin", icon: ShieldAlert },
    { href: "/admin/banners", label: "Banners Home", icon: ImageIcon },
    { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
  ];

  return (
    <nav
      aria-label="Menu administrativo"
      className="flex flex-wrap items-center gap-2"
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
            {item.badge !== undefined && item.badge > 0 && (
              <span className="rounded-full bg-[#FF7A00] px-2 py-0.5 text-[10px] font-extrabold text-white">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

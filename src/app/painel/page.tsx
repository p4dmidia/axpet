import Link from "next/link";
import {
  Briefcase,
  Calendar,
  Clock,
  Star,
  Store,
  Users,
} from "lucide-react";
import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Painel Profissional — AXPET",
};

export default async function PainelResumoPage() {
  const { provider } = await requireProviderContext();
  const supabase = await createClient();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const [servicesRes, availRes, staffRes, todayApptsRes] = await Promise.all([
    supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id)
      .eq("is_active", true),
    supabase
      .from("provider_availability")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id)
      .eq("is_active", true),
    supabase
      .from("provider_staff")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id)
      .eq("is_active", true),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id)
      .gte("starts_at", todayStart.toISOString())
      .lte("starts_at", todayEnd.toISOString())
      .in("status", ["pending_confirmation", "confirmed"]),
  ]);

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF7A00]">
            <Calendar className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Agendamentos hoje</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {todayApptsRes.count ?? 0}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#5B1A7E]">
            <Briefcase className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Serviços ativos</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {servicesRes.count ?? 0}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22A861]/15 text-[#22A861]">
            <Clock className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Dias configurados</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {availRes.count ?? 0} / 7
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFB800]/20 text-[#9A6B00]">
            <Star className="h-6 w-6 fill-[#FFB800] text-[#FFB800]" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Nota média</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {Number(provider.rating_avg || 0).toFixed(1)}{" "}
              <span className="text-xs font-semibold text-[#6E6A78]">
                ({provider.rating_count})
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Checklist rápido */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/painel/servicos"
          className="card-axpet group p-5 transition-transform hover:-translate-y-1"
        >
          <Briefcase className="h-7 w-7 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
            Gerenciar Serviços
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Cadastre preços, duração de atendimento e serviços em domicílio.
          </p>
        </Link>

        <Link
          href="/painel/horarios"
          className="card-axpet group p-5 transition-transform hover:-translate-y-1"
        >
          <Clock className="h-7 w-7 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
            Horários e Bloqueios
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Defina sua grade semanal de atendimento e marque folgas pontuais.
          </p>
        </Link>

        {provider.type === "company" ? (
          <Link
            href="/painel/equipe"
            className="card-axpet group p-5 transition-transform hover:-translate-y-1"
          >
            <Users className="h-7 w-7 text-[#FF7A00]" />
            <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
              Equipe ({staffRes.count ?? 0})
            </h2>
            <p className="mt-1 text-xs text-[#6E6A78]">
              Cadastre funcionários da clínica ou petshop com agendas próprias.
            </p>
          </Link>
        ) : (
          <Link
            href="/painel/perfil"
            className="card-axpet group p-5 transition-transform hover:-translate-y-1"
          >
            <Store className="h-7 w-7 text-[#FF7A00]" />
            <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
              Editar Minha Página
            </h2>
            <p className="mt-1 text-xs text-[#6E6A78]">
              Atualize logo, capa, galeria de fotos, endereço e descrição.
            </p>
          </Link>
        )}
      </div>
    </div>
  );
}

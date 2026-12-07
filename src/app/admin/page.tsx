import Link from "next/link";
import {
  CalendarCheck,
  CheckSquare,
  Image as ImageIcon,
  PawPrint,
  Settings,
  Store,
  Tags,
  Users,
} from "lucide-react";
import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin — AXPET",
};

export default async function AdminDashboardPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const [
    usersRes,
    petsRes,
    approvedProvRes,
    pendingProvRes,
    apptsRes,
    catsRes,
    bannersRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("pets").select("id", { count: "exact", head: true }),
    supabase
      .from("providers")
      .select("id", { count: "exact", head: true })
      .eq("approval_status", "approved"),
    supabase
      .from("providers")
      .select("id", { count: "exact", head: true })
      .eq("approval_status", "pending"),
    supabase.from("appointments").select("id", { count: "exact", head: true }),
    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("home_banners")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
  ]);

  const pendingCount = pendingProvRes.count ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#5B1A7E]">
            <Users className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Usuários</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {usersRes.count ?? 0}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF7A00]">
            <PawPrint className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Pets cadastrados</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {petsRes.count ?? 0}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22A861]/15 text-[#22A861]">
            <Store className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">
              Profissionais aprovados
            </p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {approvedProvRes.count ?? 0}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3.5 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFB800]/20 text-[#9A6B00]">
            <CalendarCheck className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Agendamentos</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {apptsRes.count ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Atalhos rápidos */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/aprovacoes"
          className="card-axpet p-5 transition-transform hover:-translate-y-1"
        >
          <div className="flex items-center justify-between">
            <CheckSquare className="h-7 w-7 text-[#FF7A00]" />
            {pendingCount > 0 && (
              <span className="rounded-full bg-[#FF7A00] px-2.5 py-0.5 text-xs font-extrabold text-white">
                {pendingCount} pendente(s)
              </span>
            )}
          </div>
          <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
            Aprovar Cadastros
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Revise documentos e aprove novos profissionais e empresas.
          </p>
        </Link>

        <Link
          href="/admin/categorias"
          className="card-axpet p-5 transition-transform hover:-translate-y-1"
        >
          <Tags className="h-7 w-7 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
            Categorias ({catsRes.count ?? 0})
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Gerencie categorias de serviços/produtos e o % de comissão.
          </p>
        </Link>

        <Link
          href="/admin/banners"
          className="card-axpet p-5 transition-transform hover:-translate-y-1"
        >
          <ImageIcon className="h-7 w-7 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
            Banners da Home ({bannersRes.count ?? 0})
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Troque imagens, títulos, links e ordem do carrossel inicial.
          </p>
        </Link>

        <Link
          href="/admin/configuracoes"
          className="card-axpet p-5 transition-transform hover:-translate-y-1"
        >
          <Settings className="h-7 w-7 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-lg font-extrabold text-[#5B1A7E]">
            Configurações
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Regras de cancelamento, prazos, raio de busca e Caramelo IA.
          </p>
        </Link>
      </div>
    </div>
  );
}

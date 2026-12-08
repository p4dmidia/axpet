import {
  CalendarCheck,
  DollarSign,
  Percent,
  ShoppingBag,
  Users,
} from "lucide-react";
import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { formatCurrencyBRL } from "@/lib/utils";
import { ExportCsvButton } from "@/components/admin/ExportCsvButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Relatórios — Admin AXPET",
};

export default async function AdminRelatoriosPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const sevenDaysAgo = new Date(Date.now() - 7 * 86400 * 1000).toISOString();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400 * 1000).toISOString();

  const [usersRes, users7Res, users30Res, apptsRes, ordersRes, paymentsRes, topProvsRes] =
    await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", sevenDaysAgo),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", thirtyDaysAgo),
      supabase.from("appointments").select("id, status, price_total"),
      supabase.from("orders").select("id, status, total_amount"),
      supabase
        .from("payments")
        .select("id, status, amount_total, platform_fee, provider_net, method, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("providers")
        .select("id, business_name, type, rating_avg, rating_count")
        .eq("approval_status", "approved")
        .order("rating_avg", { ascending: false })
        .limit(10),
    ]);

  const appts = apptsRes.data ?? [];
  const orders = ordersRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const confirmedPayments = payments.filter((p) => p.status === "confirmed");

  const grossVolume = confirmedPayments.reduce(
    (acc, p) => acc + Number(p.amount_total || 0),
    0
  );
  const totalCommission = confirmedPayments.reduce(
    (acc, p) => acc + Number(p.platform_fee || 0),
    0
  );
  const totalProviderNet = confirmedPayments.reduce(
    (acc, p) => acc + Number(p.provider_net || 0),
    0
  );

  const apptCounts = {
    total: appts.length,
    pending: appts.filter((a) => a.status === "pending_confirmation").length,
    confirmed: appts.filter((a) => a.status === "confirmed").length,
    completed: appts.filter((a) => a.status === "completed").length,
    cancelled: appts.filter((a) => a.status === "cancelled").length,
  };

  const csvRows = [
    {
      Metrica: "Total de Usuarios",
      Valor: usersRes.count ?? 0,
    },
    {
      Metrica: "Novos Usuarios (7 dias)",
      Valor: users7Res.count ?? 0,
    },
    {
      Metrica: "Novos Usuarios (30 dias)",
      Valor: users30Res.count ?? 0,
    },
    {
      Metrica: "Total de Agendamentos",
      Valor: apptCounts.total,
    },
    {
      Metrica: "Total de Pedidos Loja",
      Valor: orders.length,
    },
    {
      Metrica: "Volume Bruto Confirmado (R$)",
      Valor: grossVolume.toFixed(2),
    },
    {
      Metrica: "Comissao AXPET Recebida (R$)",
      Valor: totalCommission.toFixed(2),
    },
    {
      Metrica: "Repasse Liquido Profissionais (R$)",
      Valor: totalProviderNet.toFixed(2),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
            Relatórios Consolidados
          </h2>
          <p className="text-xs text-[#6E6A78]">
            Dados em tempo real direto do banco de dados da AXPET.
          </p>
        </div>
        <ExportCsvButton
          filename={`relatorio-axpet-${new Date().toISOString().slice(0, 10)}.csv`}
          rows={csvRows}
        />
      </div>

      {/* KPIs principais */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-axpet p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6E6A78]">
            <Users className="h-4 w-4 text-[#5B1A7E]" />
            Novos usuários
          </div>
          <p className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            {usersRes.count ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6E6A78]">
            +{users7Res.count ?? 0} nos últimos 7d • +{users30Res.count ?? 0} em
            30d
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6E6A78]">
            <CalendarCheck className="h-4 w-4 text-[#FF7A00]" />
            Agendamentos
          </div>
          <p className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            {apptCounts.total}
          </p>
          <p className="mt-1 text-xs text-[#6E6A78]">
            {apptCounts.confirmed} confirmados • {apptCounts.completed}{" "}
            concluídos • {apptCounts.cancelled} cancelados
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6E6A78]">
            <ShoppingBag className="h-4 w-4 text-[#FF7A00]" />
            Vendas confirmadas
          </div>
          <p className="font-display mt-2 text-3xl font-extrabold text-[#FF7A00]">
            {formatCurrencyBRL(grossVolume)}
          </p>
          <p className="mt-1 text-xs text-[#6E6A78]">
            {orders.length} pedido(s) na loja • {confirmedPayments.length}{" "}
            pagto(s) pagos
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6E6A78]">
            <Percent className="h-4 w-4 text-[#22A861]" />
            Comissão AXPET recebida
          </div>
          <p className="font-display mt-2 text-3xl font-extrabold text-[#22A861]">
            {formatCurrencyBRL(totalCommission)}
          </p>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Repasse líquido parceiros: {formatCurrencyBRL(totalProviderNet)}
          </p>
        </div>
      </div>

      {/* Ranking de profissionais e empresas */}
      <section className="card-axpet overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#5B1A7E]/10 px-6 py-4">
          <DollarSign className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            Profissionais e Empresas em Destaque
          </h3>
        </div>
        <div className="divide-y divide-[#5B1A7E]/10">
          {(topProvsRes.data ?? []).map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-6 py-3.5 text-sm"
            >
              <div>
                <p className="font-bold text-[#5B1A7E]">{p.business_name}</p>
                <p className="text-xs text-[#6E6A78]">
                  {p.type === "company" ? "Empresa" : "Profissional Autônomo"}
                </p>
              </div>
              <span className="font-display font-extrabold text-[#FF7A00]">
                ⭐ {Number(p.rating_avg || 0).toFixed(1)} ({p.rating_count})
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

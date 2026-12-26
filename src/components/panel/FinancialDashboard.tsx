"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Percent,
  Save,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCurrencyBRL } from "@/lib/utils";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { Button } from "@/components/ui/Button";
import {
  DEFAULT_FEE_TABLE,
  FeeSimulatorBox,
  type PlatformFeeTable,
} from "@/components/panel/FeeSimulatorBox";

export interface ProviderPaymentRow {
  id: string;
  reference_type: string;
  method: string;
  amount_total: number;
  platform_fee: number;
  provider_net: number;
  status: string;
  release_at: string | null;
  released_at: string | null;
  created_at: string;
}

export function FinancialDashboard({
  providerId,
  userId,
  initialWalletId,
  payoutDays,
  feeTable = DEFAULT_FEE_TABLE,
  payments,
}: {
  providerId: string;
  userId: string;
  initialWalletId: string;
  payoutDays: { pix: number; boleto: number; creditCard: number };
  feeTable?: PlatformFeeTable;
  payments: ProviderPaymentRow[];
}) {
  const router = useRouter();
  const [walletId, setWalletId] = useState(initialWalletId);
  const [simPrice, setSimPrice] = useState("100");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const now = Date.now();
  const confirmed = payments.filter((p) => p.status === "confirmed");

  const totalSold = confirmed.reduce((acc, p) => acc + p.amount_total, 0);
  const totalFee = confirmed.reduce((acc, p) => acc + p.platform_fee, 0);
  const totalReleased = confirmed
    .filter((p) => !p.release_at || new Date(p.release_at).getTime() <= now)
    .reduce((acc, p) => acc + p.provider_net, 0);
  const totalPendingRelease = confirmed
    .filter((p) => p.release_at && new Date(p.release_at).getTime() > now)
    .reduce((acc, p) => acc + p.provider_net, 0);

  async function handleSaveWallet(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("providers")
        .update({
          asaas_wallet_id: walletId.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", providerId)
        .eq("user_id", userId);

      if (updErr) {
        setError("Erro ao salvar Wallet ID: " + updErr.message);
        return;
      }

      setSuccess("Dados de recebimento (Split Asaas) salvos com sucesso!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPIs financeiros */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-axpet flex items-center gap-3 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#5B1A7E]">
            <DollarSign className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Total vendido</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {formatCurrencyBRL(totalSold)}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFB800]/20 text-[#9A6B00]">
            <Clock className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">
              A receber (a liberar)
            </p>
            <p className="font-display text-2xl font-extrabold text-[#FF7A00]">
              {formatCurrencyBRL(totalPendingRelease)}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold text-[#6E6A78]">
              Pix D+{payoutDays.pix} • Boleto D+{payoutDays.boleto} • Cartão D+
              {payoutDays.creditCard}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22A861]/15 text-[#22A861]">
            <Wallet className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">
              Liberado / Recebido
            </p>
            <p className="font-display text-2xl font-extrabold text-[#22A861]">
              {formatCurrencyBRL(totalReleased)}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF3E0] text-[#FF7A00]">
            <Percent className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Comissão AXPET</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {formatCurrencyBRL(totalFee)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabela de Taxas e Simulador de Repasse */}
      <section className="card-axpet space-y-4 p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
              Tabela de Comissões e Simulador de Repasse
            </h2>
            <p className="mt-1 text-xs text-[#6E6A78]">
              Veja exatamente quanto você recebe líquido em cada serviço ou
              produto antes de precificar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-[#3D0F57]">
              Simular valor (R$):
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={simPrice}
              onChange={(e) => setSimPrice(e.target.value)}
              className="h-9 w-28 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm font-bold text-[#5B1A7E]"
            />
          </div>
        </div>
        <FeeSimulatorBox
          price={Number(simPrice.replace(",", ".")) || 0}
          fees={feeTable}
        />
      </section>

      {/* Dados de recebimento Asaas Split */}
      <section className="card-axpet p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Dados de Recebimento (Split Automático Asaas)
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Informe o <strong>Wallet ID</strong> da sua conta Asaas para receber
          automaticamente a sua parte em cada pagamento via PIX ou cartão.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3 text-sm font-semibold text-[#E5484D]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3 text-sm font-semibold text-[#22A861]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form
          onSubmit={handleSaveWallet}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            placeholder="Ex.: 9c3f8a1b-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            className="h-11 flex-1 rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
          <Button type="submit" loading={saving}>
            <Save className="h-4 w-4" />
            Salvar carteira
          </Button>
        </form>
      </section>

      {/* Extrato de pagamentos */}
      <section className="card-axpet overflow-hidden">
        <div className="border-b border-[#5B1A7E]/10 px-6 py-4">
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Extrato de vendas ({payments.length})
          </h2>
        </div>

        {payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6E6A78]">
            Nenhum pagamento registrado ainda.
          </div>
        ) : (
          <div className="divide-y divide-[#5B1A7E]/10">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-2 px-6 py-4 text-sm sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-bold text-[#5B1A7E]">
                    {p.reference_type === "appointment"
                      ? "Agendamento de Serviço"
                      : "Pedido da Loja"}{" "}
                    •{" "}
                    {p.method === "pix"
                      ? "PIX"
                      : p.method === "boleto"
                      ? "Boleto"
                      : "Cartão"}
                  </p>
                  <p className="text-xs text-[#6E6A78]">
                    {formatDateTimeBR(p.created_at)} • Status:{" "}
                    <strong className="uppercase">{p.status}</strong>
                    {p.status === "confirmed" && p.release_at && (
                      <>
                        {" "}
                        •{" "}
                        {new Date(p.release_at).getTime() <= now
                          ? "Liberado"
                          : `Libera em ${new Date(
                              p.release_at
                            ).toLocaleDateString("pt-BR")}`}
                      </>
                    )}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-display text-base font-extrabold text-[#22A861]">
                    + {formatCurrencyBRL(p.provider_net)} líquido
                  </p>
                  <p className="text-xs text-[#6E6A78]">
                    Bruto: {formatCurrencyBRL(p.amount_total)} • Taxa AXPET:{" "}
                    {formatCurrencyBRL(p.platform_fee)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

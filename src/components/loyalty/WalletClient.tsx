"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Store,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";

export interface WalletStoreBalance {
  id: string;
  provider_id: string;
  provider_name: string;
  provider_slug: string;
  points_balance: number;
  cashback_balance: number;
}

export interface WalletTxItem {
  id: string;
  provider_name: string;
  kind: "earn_points" | "redeem_points" | "earn_cashback" | "redeem_cashback";
  points_delta: number;
  cashback_delta: number;
  description: string;
  created_at: string;
}

export function WalletClient({
  clubEnabled,
  clubMonthlyPrice,
  clubStatus,
  clubExpiresAt,
  pointValueBrl,
  wallets,
  transactions,
}: {
  clubEnabled: boolean;
  clubMonthlyPrice: number;
  clubStatus: "none" | "pending_payment" | "active" | "cancelled" | "expired";
  clubExpiresAt: string | null;
  pointValueBrl: number;
  wallets: WalletStoreBalance[];
  transactions: WalletTxItem[];
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"pix" | "credit_card" | "boleto">("pix");
  const [subscribing, setSubscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalCashback = wallets.reduce((acc, w) => acc + w.cashback_balance, 0);
  const totalPoints = wallets.reduce((acc, w) => acc + w.points_balance, 0);

  async function handleSubscribeClub() {
    setSubscribing(true);
    setError(null);
    try {
      const res = await fetch("/api/club/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: method }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível assinar o Clube AXPet.");
        return;
      }
      if (data.paymentId) {
        router.push(`/pagamento/${data.paymentId}`);
        return;
      }
      router.refresh();
    } catch {
      setError("Erro de conexão ao assinar o Clube.");
    } finally {
      setSubscribing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Clube de Descontos AXPet */}
      {clubEnabled && (
        <section className="rounded-[2rem] bg-gradient-to-br from-[#5B1A7E] to-[#3D0F57] p-6 text-white shadow-md sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB800] px-3 py-1 text-xs font-extrabold text-[#3D0F57]">
                <Crown className="h-3.5 w-3.5" />
                Clube de Descontos AXPet
              </span>
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                {clubStatus === "active"
                  ? "Você é membro ativo do Clube AXPet!"
                  : `Descontos exclusivos em lojas parceiras por ${
                      clubMonthlyPrice === 0
                        ? "R$ 0,00"
                        : `${formatCurrencyBRL(clubMonthlyPrice)}/mês`
                    }`}
              </h2>
              <p className="text-xs text-white/85 sm:text-sm">
                {clubStatus === "active"
                  ? `Seus descontos exclusivos do Clube são aplicados automaticamente no carrinho${
                      clubExpiresAt
                        ? ` (válido até ${new Date(
                            clubExpiresAt
                          ).toLocaleDateString("pt-BR")})`
                        : ""
                    }.`
                  : "Assine o Clube AXPet e ganhe desconto automático nas empresas participantes, acumulável com pontos e cashback."}
              </p>
            </div>

            {clubStatus === "active" ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-[#22A861] px-4 py-2 text-xs font-extrabold text-white">
                <CheckCircle2 className="h-4 w-4" />
                Clube Ativo
              </span>
            ) : (
              <div className="space-y-2.5">
                <div className="flex gap-1.5">
                  {(["pix", "credit_card", "boleto"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                        method === m
                          ? "bg-[#FFB800] text-[#3D0F57]"
                          : "bg-white/15 text-white"
                      }`}
                    >
                      {m === "pix" ? "PIX" : m === "credit_card" ? "Cartão" : "Boleto"}
                    </button>
                  ))}
                </div>
                <Button
                  type="button"
                  size="sm"
                  loading={subscribing}
                  onClick={handleSubscribeClub}
                >
                  Assinar Clube AXPet
                </Button>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#E5484D]/25 p-3 text-xs font-bold text-white">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>
      )}

      {/* Resumo da Carteira */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-axpet p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6A78]">
            <span>Cashback disponível</span>
            <Wallet className="h-4 w-4 text-[#22A861]" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold text-[#197A46]">
            {formatCurrencyBRL(totalCashback)}
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6A78]">
            <span>Pontos acumulados</span>
            <Coins className="h-4 w-4 text-[#FF7A00]" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold text-[#5B1A7E]">
            {totalPoints} pts
          </p>
          <p className="text-[11px] text-[#6E6A78]">
            Equivale a ~{formatCurrencyBRL(totalPoints * pointValueBrl)}
          </p>
        </div>

        <Link
          href="/cachiblack"
          className="card-axpet flex flex-col justify-between bg-gradient-to-br from-[#FFF7EE] to-[#EFE6F7] p-5 transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between text-xs font-extrabold text-[#5B1A7E]">
            <span>Ofertas Relâmpago</span>
            <Flame className="h-4 w-4 text-[#FF7A00]" />
          </div>
          <p className="font-display mt-2 text-lg font-extrabold text-[#3D0F57]">
            Ver vitrine Cachiblack →
          </p>
        </Link>
      </div>

      {/* Saldos por Loja */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Seus saldos por loja
        </h2>
        {wallets.length === 0 ? (
          <p className="text-sm text-[#6E6A78]">
            Você ainda não acumulou pontos ou cashback. Compre em lojas
            participantes e seus créditos aparecerão aqui para resgate no
            próximo pedido!
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {wallets.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#5B1A7E]/12 bg-[#FBF8FD] p-4"
              >
                <div>
                  <Link
                    href={`/profissional/${w.provider_slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
                  >
                    <Store className="h-4 w-4 text-[#FF7A00]" />
                    {w.provider_name}
                  </Link>
                  <p className="mt-1 text-xs text-[#6E6A78]">
                    Resgatável no carrinho ao comprar nesta loja
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-[#197A46]">
                    {formatCurrencyBRL(w.cashback_balance)}
                  </p>
                  <p className="text-xs font-bold text-[#5B1A7E]">
                    {w.points_balance} pts
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Extrato */}
      <section className="card-axpet space-y-3 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Extrato de Pontos e Cashback
        </h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-[#6E6A78]">
            Nenhuma movimentação registrada ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5B1A7E]/10 bg-[#FBF8FD] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#3D0F57]">{tx.description}</p>
                  <p className="text-[#6E6A78]">
                    {tx.provider_name} •{" "}
                    {new Date(tx.created_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <div className="text-right font-extrabold">
                  {tx.cashback_delta !== 0 && (
                    <span
                      className={
                        tx.cashback_delta > 0
                          ? "text-[#197A46]"
                          : "text-[#E5484D]"
                      }
                    >
                      {tx.cashback_delta > 0 ? "+" : ""}
                      {formatCurrencyBRL(tx.cashback_delta)}
                    </span>
                  )}
                  {tx.points_delta !== 0 && (
                    <span
                      className={`ml-2 ${
                        tx.points_delta > 0
                          ? "text-[#5B1A7E]"
                          : "text-[#E5484D]"
                      }`}
                    >
                      {tx.points_delta > 0 ? "+" : ""}
                      {tx.points_delta} pts
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";
import type {
  AdPackageRow,
  AdPlacementRow,
} from "@/components/admin/AdminAdsClient";

export interface ProviderCampaignRow {
  id: string;
  placement_slug: string;
  target_type: string;
  title: string;
  headline?: string;
  target_city?: string;
  target_species?: string;
  days: number;
  credits_spent: number;
  impressions_count?: number;
  clicks_count?: number;
  status: string;
  ends_at: string;
}

export interface ProviderAdTxRow {
  id: string;
  kind: string;
  credits_delta: number;
  description: string;
  created_at: string;
}

export function ProviderAdsClient({
  creditsBalance,
  packages,
  placements,
  products,
  campaigns,
  transactions,
}: {
  creditsBalance: number;
  packages: AdPackageRow[];
  placements: AdPlacementRow[];
  products: { id: string; name: string }[];
  campaigns: ProviderCampaignRow[];
  transactions: ProviderAdTxRow[];
}) {
  const router = useRouter();
  const [payMethod, setPayMethod] = useState<"pix" | "credit_card" | "boleto">(
    "pix"
  );
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const [placementSlug, setPlacementSlug] = useState<string>(
    placements[0]?.slug ?? "home_featured"
  );
  const [days, setDays] = useState(7);
  const [headline, setHeadline] = useState("");
  const [targetCity, setTargetCity] = useState("");
  const [targetSpecies, setTargetSpecies] = useState<
    "all" | "dog" | "cat" | "bird" | "other"
  >("all");
  const [targetProductId, setTargetProductId] = useState(products[0]?.id ?? "");
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedPlacement =
    placements.find((p) => p.slug === placementSlug) ?? placements[0];
  const estimatedCost =
    (selectedPlacement?.credits_per_day ?? 0) * Math.max(1, days);

  async function handleBuyPackage(pkgId: string) {
    setBuyingId(pkgId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/ads/credits/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkgId, paymentMethod: payMethod }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao comprar créditos.");
        return;
      }
      if (data.paymentId) {
        router.push(`/pagamento/${data.paymentId}`);
        return;
      }
      setSuccess("Créditos adicionados à sua conta!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao comprar pacote.");
    } finally {
      setBuyingId(null);
    }
  }

  async function handleCreateCampaign(e: FormEvent) {
    e.preventDefault();
    if (!selectedPlacement) return;
    setCreating(true);
    setError(null);
    setSuccess(null);
    try {
      const isShop = selectedPlacement.slug === "shop_featured" && targetProductId;
      const res = await fetch("/api/ads/campaigns/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placementSlug: selectedPlacement.slug,
          targetType: isShop ? "product" : "provider",
          targetId: isShop ? targetProductId : null,
          headline: headline.trim(),
          targetCity: targetCity.trim(),
          targetSpecies,
          days,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível ativar o destaque.");
        return;
      }
      setHeadline("");
      setSuccess(
        `Destaque "${selectedPlacement.name}" ativado por ${days} dia(s)!`
      );
      router.refresh();
    } catch {
      setError("Erro de conexão ao ativar destaque.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleCampaign(c: ProviderCampaignRow) {
    setTogglingId(c.id);
    try {
      const nextStatus = c.status === "active" ? "paused" : "active";
      const supabase = createClient();
      await supabase
        .from("ad_campaigns")
        .update({ status: nextStatus })
        .eq("id", c.id);
      router.refresh();
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Saldo atual */}
      <div className="rounded-[2rem] bg-gradient-to-r from-[#5B1A7E] to-[#3D0F57] p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFB800] uppercase">
            <Sparkles className="h-4 w-4" />
            Impulsione sua marca na AXPET
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold sm:text-3xl">
            Saldo atual: {creditsBalance} crédito(s)
          </h2>
          <p className="mt-1 text-xs text-white/80">
            Use seus créditos para destacar seu perfil ou produtos na Home, no
            topo da Busca e na Loja Pet.
          </p>
        </div>
        <Coins className="h-12 w-12 text-[#FFB800]" />
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#197A46]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Ativar Destaque */}
      <section className="card-axpet space-y-4 p-6">
        <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Megaphone className="h-5 w-5 text-[#FF7A00]" />
          Criar Destaque com Créditos
        </h3>
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Onde destacar
              </label>
              <select
                value={placementSlug}
                onChange={(e) => setPlacementSlug(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold"
              >
                {placements.map((pl) => (
                  <option key={pl.id} value={pl.slug}>
                    {pl.name} ({pl.credits_per_day} créd./dia)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Duração (dias)
              </label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold"
              >
                {[1, 3, 7, 15, 30].map((d) => (
                  <option key={d} value={d}>
                    {d} dia{d > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            {placementSlug === "shop_featured" && products.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Produto em destaque
                </label>
                <select
                  value={targetProductId}
                  onChange={(e) => setTargetProductId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold"
                >
                  {products.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Chamada do anúncio (opcional)
              </label>
              <input
                type="text"
                maxLength={140}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Ex.: Banho & Tosa com 15% OFF esta semana!"
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Cidade alvo (vazio = todas)
              </label>
              <input
                type="text"
                maxLength={80}
                value={targetCity}
                onChange={(e) => setTargetCity(e.target.value)}
                placeholder="Ex.: São Paulo"
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Público (espécie do pet)
              </label>
              <select
                value={targetSpecies}
                onChange={(e) =>
                  setTargetSpecies(
                    e.target.value as "all" | "dog" | "cat" | "bird" | "other"
                  )
                }
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold"
              >
                <option value="all">Todos os pets</option>
                <option value="dog">Tutores de Cães</option>
                <option value="cat">Tutores de Gatos</option>
                <option value="bird">Tutores de Aves</option>
                <option value="other">Outros pets</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FBF8FD] p-4 text-xs">
            <span>
              Custo total:{" "}
              <strong className="text-base text-[#FF7A00]">
                {estimatedCost} créditos
              </strong>{" "}
              (seu saldo: <strong>{creditsBalance}</strong>)
            </span>
            <Button
              type="submit"
              size="sm"
              loading={creating}
              disabled={creditsBalance < estimatedCost}
            >
              Ativar destaque agora
            </Button>
          </div>
        </form>
      </section>

      {/* Comprar Pacotes de Créditos */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Comprar Créditos de Anúncios
          </h3>
          <div className="flex gap-1.5">
            {(["pix", "credit_card", "boleto"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPayMethod(m)}
                className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                  payMethod === m
                    ? "bg-[#5B1A7E] text-white"
                    : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/20"
                }`}
              >
                {m === "pix" ? "PIX" : m === "credit_card" ? "Cartão" : "Boleto"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="card-axpet flex flex-col justify-between p-5 space-y-3"
            >
              <div>
                <span className="rounded-full bg-[#EFE6F7] px-3 py-1 text-[11px] font-extrabold text-[#5B1A7E]">
                  {pkg.credits} créditos
                </span>
                <h4 className="font-display mt-2 text-lg font-extrabold text-[#3D0F57]">
                  {pkg.name}
                </h4>
                <p className="font-display mt-1 text-2xl font-extrabold text-[#FF7A00]">
                  {pkg.price === 0 ? "Gratuito" : formatCurrencyBRL(pkg.price)}
                </p>
                {pkg.description && (
                  <p className="mt-1 text-xs text-[#6E6A78]">
                    {pkg.description}
                  </p>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                className="w-full"
                loading={buyingId === pkg.id}
                onClick={() => handleBuyPackage(pkg.id)}
              >
                Comprar pacote
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Campanhas e Extrato */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card-axpet space-y-3 p-5">
          <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            Minhas Campanhas ({campaigns.length})
          </h3>
          {campaigns.length === 0 ? (
            <p className="text-xs text-[#6E6A78]">
              Nenhuma campanha criada ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {campaigns.map((c) => {
                const imp = c.impressions_count ?? 0;
                const clk = c.clicks_count ?? 0;
                const ctr = imp > 0 ? ((clk / imp) * 100).toFixed(1) : "0.0";
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FBF8FD] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#3D0F57]">
                        {c.placement_slug} • {c.days} dia(s) •{" "}
                        <span className="text-[#FF7A00]">
                          -{c.credits_spent} créd.
                        </span>
                      </p>
                      <p className="text-[#6E6A78]">
                        {imp} views • {clk} cliques ({ctr}% CTR) • Até{" "}
                        {new Date(c.ends_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      loading={togglingId === c.id}
                      onClick={() => handleToggleCampaign(c)}
                    >
                      {c.status === "active" ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" />
                          Pausar
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" />
                          Retomar
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card-axpet space-y-3 p-5">
          <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            Extrato de Créditos
          </h3>
          {transactions.length === 0 ? (
            <p className="text-xs text-[#6E6A78]">
              Nenhuma movimentação ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-2xl bg-[#FBF8FD] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#3D0F57]">{t.description}</p>
                    <p className="text-[#6E6A78]">
                      {new Date(t.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <span
                    className={`font-extrabold ${
                      t.credits_delta > 0 ? "text-[#197A46]" : "text-[#E5484D]"
                    }`}
                  >
                    {t.credits_delta > 0 ? "+" : ""}
                    {t.credits_delta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

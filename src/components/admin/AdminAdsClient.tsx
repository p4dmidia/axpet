"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Megaphone, Plus, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";

export interface AdPackageRow {
  id: string;
  name: string;
  credits: number;
  price: number;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface AdPlacementRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  credits_per_day: number;
  max_slots?: number;
  frequency_every?: number;
  is_active: boolean;
}

export interface AdminCampaignItem {
  id: string;
  provider_name: string;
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

export function AdminAdsClient({
  initialPackages,
  initialPlacements,
  initialCampaigns,
}: {
  initialPackages: AdPackageRow[];
  initialPlacements: AdPlacementRow[];
  initialCampaigns: AdminCampaignItem[];
}) {
  const router = useRouter();
  const [packages, setPackages] = useState(initialPackages);
  const [placements, setPlacements] = useState(initialPlacements);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newPkg, setNewPkg] = useState({
    name: "",
    credits: "100",
    price: "89.90",
    description: "",
  });

  async function savePlacement(pl: AdPlacementRow) {
    setBusyId(pl.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("ad_placements")
        .update({
          name: pl.name.trim(),
          description: pl.description.trim(),
          credits_per_day: Math.max(0, Number(pl.credits_per_day) || 0),
          max_slots: Math.max(1, Number(pl.max_slots ?? 4) || 4),
          frequency_every: Math.max(1, Number(pl.frequency_every ?? 7) || 7),
          is_active: pl.is_active,
        })
        .eq("id", pl.id);
      if (error) {
        setFeedback("Erro ao salvar espaço: " + error.message);
        return;
      }
      setFeedback(`Espaço "${pl.name}" atualizado!`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function savePackage(pkg: AdPackageRow) {
    setBusyId(pkg.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("ad_credit_packages")
        .update({
          name: pkg.name.trim(),
          credits: Math.max(1, Number(pkg.credits) || 1),
          price: Math.max(0, Number(pkg.price) || 0),
          description: pkg.description.trim(),
          is_active: pkg.is_active,
        })
        .eq("id", pkg.id);
      if (error) {
        setFeedback("Erro ao salvar pacote: " + error.message);
        return;
      }
      setFeedback(`Pacote "${pkg.name}" atualizado!`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function createPackage(e: FormEvent) {
    e.preventDefault();
    if (!newPkg.name.trim()) return;
    setBusyId("new-pkg");
    setFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("ad_credit_packages")
        .insert({
          name: newPkg.name.trim(),
          credits: Math.max(1, Number(newPkg.credits) || 10),
          price: Math.max(0, Number(newPkg.price.replace(",", ".")) || 0),
          description: newPkg.description.trim(),
          is_active: true,
          sort_order: packages.length + 1,
        })
        .select("*")
        .single();
      if (error || !data) {
        setFeedback("Erro ao criar pacote: " + (error?.message ?? ""));
        return;
      }
      setPackages((prev) => [
        ...prev,
        {
          ...(data as AdPackageRow),
          credits: Number(data.credits),
          price: Number(data.price),
        },
      ]);
      setNewPkg({ name: "", credits: "100", price: "89.90", description: "" });
      setFeedback("Novo pacote de créditos criado!");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#197A46]">
          {feedback}
        </div>
      )}

      {/* Espaços de Destaque */}
      <section className="card-axpet space-y-4 p-6">
        <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Megaphone className="h-5 w-5 text-[#FF7A00]" />
          Espaços de Destaque (custo em créditos por dia)
        </h3>
        <div className="space-y-3">
          {placements.map((pl) => {
            const isSocialNative = pl.slug.endsWith("_native");
            return (
              <div
                key={pl.id}
                className="grid gap-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                    Espaço ({pl.slug})
                  </label>
                  <input
                    type="text"
                    value={pl.name}
                    onChange={(e) =>
                      setPlacements((prev) =>
                        prev.map((x) =>
                          x.id === pl.id ? { ...x, name: e.target.value } : x
                        )
                      )
                    }
                    className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                    Créd./dia (0=grátis)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pl.credits_per_day}
                    onChange={(e) =>
                      setPlacements((prev) =>
                        prev.map((x) =>
                          x.id === pl.id
                            ? { ...x, credits_per_day: Number(e.target.value) }
                            : x
                        )
                      )
                    }
                    className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                    {isSocialNative ? "A cada X posts" : "Vagas no slide"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={
                      isSocialNative
                        ? pl.frequency_every ?? 7
                        : pl.max_slots ?? 4
                    }
                    onChange={(e) =>
                      setPlacements((prev) =>
                        prev.map((x) =>
                          x.id === pl.id
                            ? isSocialNative
                              ? { ...x, frequency_every: Number(e.target.value) }
                              : { ...x, max_slots: Number(e.target.value) }
                            : x
                        )
                      )
                    }
                    className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#3D0F57] sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={pl.is_active}
                    onChange={(e) =>
                      setPlacements((prev) =>
                        prev.map((x) =>
                          x.id === pl.id
                            ? { ...x, is_active: e.target.checked }
                            : x
                        )
                      )
                    }
                    className="h-4 w-4 accent-[#FF7A00]"
                  />
                  Ativo
                </label>
                <div className="sm:col-span-2">
                  <Button
                    type="button"
                    size="sm"
                    loading={busyId === pl.id}
                    onClick={() => savePlacement(pl)}
                  >
                    <Save className="h-3.5 w-3.5" />
                    Salvar
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pacotes de Créditos */}
      <section className="card-axpet space-y-4 p-6">
        <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Pacotes de Créditos à Venda
        </h3>

        <div className="space-y-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="grid gap-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                  Nome do pacote
                </label>
                <input
                  type="text"
                  value={pkg.name}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((x) =>
                        x.id === pkg.id ? { ...x, name: e.target.value } : x
                      )
                    )
                  }
                  className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                  Créditos
                </label>
                <input
                  type="number"
                  min={1}
                  value={pkg.credits}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((x) =>
                        x.id === pkg.id
                          ? { ...x, credits: Number(e.target.value) }
                          : x
                      )
                    )
                  }
                  className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                  Preço ({formatCurrencyBRL(pkg.price)})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={pkg.price}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((x) =>
                        x.id === pkg.id
                          ? { ...x, price: Number(e.target.value) }
                          : x
                      )
                    )
                  }
                  className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#3D0F57] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={pkg.is_active}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((x) =>
                        x.id === pkg.id
                          ? { ...x, is_active: e.target.checked }
                          : x
                      )
                    )
                  }
                  className="h-4 w-4 accent-[#FF7A00]"
                />
                Ativo
              </label>
              <div className="sm:col-span-2">
                <Button
                  type="button"
                  size="sm"
                  loading={busyId === pkg.id}
                  onClick={() => savePackage(pkg)}
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar
                </Button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={createPackage}
          className="grid gap-2 rounded-2xl border border-dashed border-[#5B1A7E]/30 p-4 sm:grid-cols-4"
        >
          <input
            type="text"
            required
            value={newPkg.name}
            onChange={(e) => setNewPkg((s) => ({ ...s, name: e.target.value }))}
            placeholder="Novo pacote (nome)"
            className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
          />
          <input
            type="number"
            min={1}
            value={newPkg.credits}
            onChange={(e) =>
              setNewPkg((s) => ({ ...s, credits: e.target.value }))
            }
            placeholder="Qtd. créditos"
            className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
          />
          <input
            type="number"
            step="0.01"
            min={0}
            value={newPkg.price}
            onChange={(e) => setNewPkg((s) => ({ ...s, price: e.target.value }))}
            placeholder="Preço (R$)"
            className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
          />
          <Button type="submit" size="sm" loading={busyId === "new-pkg"}>
            <Plus className="h-4 w-4" />
            Criar pacote
          </Button>
        </form>
      </section>

      {/* Campanhas Recentes */}
      <section className="card-axpet space-y-3 p-6">
        <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Campanhas de Destaque ({initialCampaigns.length})
        </h3>
        {initialCampaigns.length === 0 ? (
          <p className="text-sm text-[#6E6A78]">
            Nenhuma campanha ativa ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {initialCampaigns.map((c) => {
              const imp = c.impressions_count ?? 0;
              const clk = c.clicks_count ?? 0;
              const ctr = imp > 0 ? ((clk / imp) * 100).toFixed(1) : "0.0";
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5B1A7E]/12 bg-[#FBF8FD] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#3D0F57]">
                      {c.provider_name} — {c.placement_slug} ({c.days} dia(s))
                      {c.target_city ? ` • ${c.target_city}` : ""}
                      {c.target_species && c.target_species !== "all"
                        ? ` • ${c.target_species}`
                        : ""}
                    </p>
                    <p className="text-[#6E6A78]">
                      {c.credits_spent} créditos • {imp} views • {clk} cliques (
                      {ctr}% CTR) • Até{" "}
                      {new Date(c.ends_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#22A861]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#197A46]">
                    {c.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

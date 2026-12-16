"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Calendar,
  Package,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";

export interface MySubscriptionItem {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string | null;
  provider_name: string;
  provider_slug: string;
  quantity: number;
  interval_days: 15 | 30 | 45 | 60;
  discount_percent: number;
  final_price: number;
  status: "active" | "paused" | "cancelled";
  next_billing_date: string;
  payment_method: string;
}

export function MySubscriptionsClient({
  initialSubscriptions,
}: {
  initialSubscriptions: MySubscriptionItem[];
}) {
  const router = useRouter();
  const [subs, setSubs] = useState(initialSubscriptions);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function updateSub(
    id: string,
    patch: Partial<{
      status: "active" | "paused" | "cancelled";
      next_billing_date: string;
      interval_days: 15 | 30 | 45 | 60;
    }>,
    msg: string
  ) {
    setBusyId(id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("product_subscriptions")
        .update({
          ...patch,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) {
        setFeedback("Erro ao atualizar assinatura: " + error.message);
        return;
      }

      setSubs((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
      );
      setFeedback(msg);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (subs.length === 0) {
    return (
      <div className="card-axpet p-10 text-center space-y-3">
        <RefreshCw className="mx-auto h-10 w-10 text-[#22A861]" />
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Você ainda não tem assinaturas recorrentes
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Assine rações, tapetes higiênicos e petiscos na Loja Pet com desconto
          e entrega programada.
        </p>
        <Link
          href="/loja"
          className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
        >
          Explorar Loja Pet
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#197A46]">
          {feedback}
        </div>
      )}

      {subs.map((s) => (
        <div key={s.id} className="card-axpet space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#EFE6F7]">
                {s.product_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.product_image}
                    alt={s.product_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Package className="h-7 w-7 text-[#5B1A7E]/40" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/loja/produto/${s.product_id}`}
                    className="font-display text-lg font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
                  >
                    {s.product_name}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      s.status === "active"
                        ? "bg-[#22A861]/15 text-[#197A46]"
                        : s.status === "paused"
                        ? "bg-[#FFB800]/20 text-[#9A6B00]"
                        : "bg-[#E5484D]/15 text-[#E5484D]"
                    }`}
                  >
                    {s.status === "active"
                      ? "Ativa"
                      : s.status === "paused"
                      ? "Pausada"
                      : "Cancelada"}
                  </span>
                </div>
                <p className="text-xs text-[#6E6A78]">
                  Loja:{" "}
                  <Link
                    href={`/profissional/${s.provider_slug}`}
                    className="font-bold text-[#5B1A7E] hover:underline"
                  >
                    {s.provider_name}
                  </Link>{" "}
                  • {s.quantity} un. •{" "}
                  <strong className="text-[#FF7A00]">
                    {formatCurrencyBRL(s.final_price)}
                  </strong>{" "}
                  a cada <strong>{s.interval_days} dias</strong>
                  {s.discount_percent > 0 && ` (${s.discount_percent}% OFF)`}
                </p>
              </div>
            </div>

            {s.status !== "cancelled" && (
              <div className="flex flex-wrap gap-2">
                {s.status === "active" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    loading={busyId === s.id}
                    onClick={() =>
                      updateSub(s.id, { status: "paused" }, "Assinatura pausada.")
                    }
                  >
                    <PauseCircle className="h-4 w-4" />
                    Pausar
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    loading={busyId === s.id}
                    onClick={() =>
                      updateSub(s.id, { status: "active" }, "Assinatura retomada!")
                    }
                  >
                    <PlayCircle className="h-4 w-4" />
                    Retomar
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={busyId === s.id}
                  onClick={() =>
                    updateSub(
                      s.id,
                      { status: "cancelled" },
                      "Assinatura cancelada."
                    )
                  }
                >
                  <XCircle className="h-4 w-4 text-[#E5484D]" />
                  Cancelar
                </Button>
              </div>
            )}
          </div>

          {s.status !== "cancelled" && (
            <div className="grid gap-3 rounded-2xl bg-[#FBF8FD] p-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#3D0F57]">
                  <Calendar className="h-3.5 w-3.5 text-[#FF7A00]" />
                  Próxima data de cobrança/entrega
                </label>
                <input
                  type="date"
                  value={s.next_billing_date}
                  disabled={busyId === s.id}
                  onChange={(e) => {
                    if (e.target.value) {
                      updateSub(
                        s.id,
                        { next_billing_date: e.target.value },
                        "Próxima data atualizada!"
                      );
                    }
                  }}
                  className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#3D0F57]">
                  <RefreshCw className="h-3.5 w-3.5 text-[#5B1A7E]" />
                  Periodicidade
                </label>
                <select
                  value={s.interval_days}
                  disabled={busyId === s.id}
                  onChange={(e) =>
                    updateSub(
                      s.id,
                      {
                        interval_days: Number(e.target.value) as
                          | 15
                          | 30
                          | 45
                          | 60,
                      },
                      "Periodicidade atualizada!"
                    )
                  }
                  className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                >
                  <option value={15}>A cada 15 dias</option>
                  <option value={30}>A cada 30 dias</option>
                  <option value={45}>A cada 45 dias</option>
                  <option value={60}>A cada 60 dias</option>
                </select>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

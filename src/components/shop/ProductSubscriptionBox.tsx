"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";

export function ProductSubscriptionBox({
  productId,
  basePrice,
  discountPercent,
  stockQty,
  offersPickup,
  offersLocalDelivery,
  localDeliveryFee,
  isLoggedIn,
}: {
  productId: string;
  basePrice: number;
  discountPercent: number;
  stockQty: number;
  offersPickup: boolean;
  offersLocalDelivery: boolean;
  localDeliveryFee: number;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [intervalDays, setIntervalDays] = useState<15 | 30 | 45 | 60>(30);
  const [quantity, setQuantity] = useState(1);
  const [deliveryMethod, setDeliveryMethod] = useState<
    "pickup" | "local_delivery"
  >(offersPickup ? "pickup" : "local_delivery");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [city, setCity] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "pix" | "credit_card" | "boleto"
  >("pix");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (stockQty <= 0) return null;

  const discountedUnit =
    Math.round(basePrice * (1 - discountPercent / 100) * 100) / 100;
  const deliveryFee =
    deliveryMethod === "local_delivery" ? localDeliveryFee : 0;
  const total = Math.round((discountedUnit * quantity + deliveryFee) * 100) / 100;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isLoggedIn) {
      router.push(`/entrar?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (deliveryMethod === "local_delivery" && (!street.trim() || !number.trim())) {
      setError("Informe rua e número para a entrega recorrente.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/subscriptions/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          quantity,
          intervalDays,
          deliveryMethod,
          deliveryAddress:
            deliveryMethod === "local_delivery"
              ? { street: street.trim(), number: number.trim(), city: city.trim() }
              : undefined,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível criar sua assinatura.");
        return;
      }
      router.push(`/pagamento/${data.paymentId}`);
      router.refresh();
    } catch {
      setError("Erro de conexão ao assinar produto.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border-2 border-[#22A861]/30 bg-[#22A861]/5 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#197A46]">
            <RefreshCw className="h-4 w-4" />
            Compra Recorrente (Assinatura)
            {discountPercent > 0 ? ` • ${discountPercent}% OFF` : ""}
          </p>
          <p className="text-xs text-[#3D0F57]">
            Receba automaticamente a cada 15, 30, 45 ou 60 dias por{" "}
            <strong className="text-[#197A46]">
              {formatCurrencyBRL(discountedUnit)}
            </strong>{" "}
            /un. Pause ou cancele quando quiser!
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={open ? "outline" : "primary"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Fechar" : "Assinar"}
        </Button>
      </div>

      {open && (
        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#22A861]/20 pt-3">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-2.5 text-xs font-semibold text-[#E5484D]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#3D0F57]">
                Periodicidade
              </label>
              <select
                value={intervalDays}
                onChange={(e) =>
                  setIntervalDays(Number(e.target.value) as 15 | 30 | 45 | 60)
                }
                className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
              >
                <option value={15}>A cada 15 dias</option>
                <option value={30}>A cada 30 dias (mensal)</option>
                <option value={45}>A cada 45 dias</option>
                <option value={60}>A cada 60 dias</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#3D0F57]">
                Quantidade por entrega
              </label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
              >
                {Array.from({ length: Math.min(10, stockQty) }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} unidade{i > 0 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {offersPickup && (
              <button
                type="button"
                onClick={() => setDeliveryMethod("pickup")}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer ${
                  deliveryMethod === "pickup"
                    ? "border-[#5B1A7E] bg-[#5B1A7E] text-white"
                    : "border-[#5B1A7E]/20 bg-white text-[#5B1A7E]"
                }`}
              >
                Retirada grátis
              </button>
            )}
            {offersLocalDelivery && (
              <button
                type="button"
                onClick={() => setDeliveryMethod("local_delivery")}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer ${
                  deliveryMethod === "local_delivery"
                    ? "border-[#5B1A7E] bg-[#5B1A7E] text-white"
                    : "border-[#5B1A7E]/20 bg-white text-[#5B1A7E]"
                }`}
              >
                Entrega local ({formatCurrencyBRL(localDeliveryFee)})
              </button>
            )}
          </div>

          {deliveryMethod === "local_delivery" && (
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Rua / Av. *"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Número *"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
              />
              <input
                type="text"
                placeholder="Cidade"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs sm:col-span-3"
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {(["pix", "credit_card", "boleto"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`h-8 rounded-full border text-[11px] font-bold cursor-pointer ${
                  paymentMethod === m
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                }`}
              >
                {m === "pix" ? "PIX" : m === "credit_card" ? "Cartão" : "Boleto"}
              </button>
            ))}
          </div>

          <Button type="submit" size="sm" className="w-full" loading={submitting}>
            Confirmar assinatura ({formatCurrencyBRL(total)} a cada {intervalDays} dias)
          </Button>
        </form>
      )}
    </div>
  );
}

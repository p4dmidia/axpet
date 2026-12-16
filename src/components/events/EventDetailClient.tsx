"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Ticket } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";
import {
  calculateEventTicketPricing,
  type EventFeeMode,
} from "@/lib/event-fees";

export interface PublicEventLot {
  id: string;
  name: string;
  price: number;
  quantity_total: number;
  quantity_sold: number;
}

export function EventDetailClient({
  eventId,
  lots,
  feePercent,
  feeMode,
  isLoggedIn,
  defaultName,
  defaultEmail,
}: {
  eventId: string;
  lots: PublicEventLot[];
  feePercent: number;
  feeMode: EventFeeMode;
  isLoggedIn: boolean;
  defaultName: string;
  defaultEmail: string;
}) {
  const router = useRouter();
  const [selectedLotId, setSelectedLotId] = useState(lots[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [attendeeName, setAttendeeName] = useState(defaultName);
  const [attendeeEmail, setAttendeeEmail] = useState(defaultEmail);
  const [paymentMethod, setPaymentMethod] = useState<
    "pix" | "credit_card" | "boleto"
  >("pix");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedLot = lots.find((l) => l.id === selectedLotId) ?? lots[0];
  const remaining = selectedLot
    ? Math.max(0, selectedLot.quantity_total - selectedLot.quantity_sold)
    : 0;

  const pricing = calculateEventTicketPricing({
    ticketPrice: selectedLot?.price ?? 0,
    quantity,
    feePercent,
    feeMode,
  });

  async function handlePurchase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedLot) return;
    setError(null);

    if (!isLoggedIn) {
      router.push(`/entrar?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/events/tickets/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          lotId: selectedLot.id,
          quantity,
          attendeeName,
          attendeeEmail,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível reservar seu ingresso.");
        return;
      }

      if (data.paymentId) {
        router.push(`/pagamento/${data.paymentId}`);
      } else {
        router.push("/ingressos");
      }
      router.refresh();
    } catch {
      setError("Erro de conexão ao emitir ingresso.");
    } finally {
      setSubmitting(false);
    }
  }

  if (lots.length === 0) {
    return (
      <div className="card-axpet p-6 text-center text-sm text-[#6E6A78]">
        Nenhum lote disponível para este evento no momento.
      </div>
    );
  }

  return (
    <form onSubmit={handlePurchase} className="card-axpet space-y-4 p-6">
      <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
        <Ticket className="h-5 w-5 text-[#FF7A00]" />
        Ingressos
      </h2>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3 text-xs font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        {lots.map((lot) => {
          const avail = Math.max(0, lot.quantity_total - lot.quantity_sold);
          const active = lot.id === selectedLot?.id;
          return (
            <button
              key={lot.id}
              type="button"
              disabled={avail === 0}
              onClick={() => {
                setSelectedLotId(lot.id);
                setQuantity(1);
              }}
              className={`flex w-full items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                active
                  ? "border-[#FF7A00] bg-[#FFF7EE]"
                  : "border-[#5B1A7E]/15 bg-[#FBF8FD]"
              }`}
            >
              <div>
                <p className="text-sm font-extrabold text-[#3D0F57]">
                  {lot.name}
                </p>
                <p className="text-[11px] text-[#6E6A78]">
                  {avail > 0 ? `${avail} disponíveis` : "Esgotado"}
                </p>
              </div>
              <span className="font-display text-base font-extrabold text-[#5B1A7E]">
                {lot.price === 0 ? "Gratuito" : formatCurrencyBRL(lot.price)}
              </span>
            </button>
          );
        })}
      </div>

      {remaining > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Quantidade
              </label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm font-bold"
              >
                {Array.from({ length: Math.min(10, remaining) }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} ingresso{i > 0 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Nome no ingresso *
              </label>
              <input
                type="text"
                required
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                placeholder="Nome completo"
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              E-mail para confirmação
            </label>
            <input
              type="email"
              value={attendeeEmail}
              onChange={(e) => setAttendeeEmail(e.target.value)}
              placeholder="seu@email.com"
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>

          {/* Resumo transparente de valores */}
          <div className="space-y-1.5 rounded-2xl bg-[#FBF8FD] p-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6E6A78]">
                {quantity}x {selectedLot?.name}
              </span>
              <span className="font-bold">
                {formatCurrencyBRL(pricing.subtotalTickets)}
              </span>
            </div>
            {pricing.unitTicketPrice > 0 && pricing.feeMode === "add" && (
              <div className="flex justify-between">
                <span className="text-[#6E6A78]">
                  Taxa de serviço AXPet ({pricing.feePercent}%)
                </span>
                <span className="font-bold">
                  {formatCurrencyBRL(pricing.totalPlatformFee)}
                </span>
              </div>
            )}
            {pricing.unitTicketPrice > 0 && pricing.feeMode === "deduct" && (
              <p className="text-[11px] font-semibold text-[#197A46]">
                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                Sem taxa adicional para o comprador (taxa absorvida pelo
                organizador).
              </p>
            )}
            <hr className="border-[#5B1A7E]/10" />
            <div className="flex items-center justify-between text-sm">
              <span className="font-extrabold text-[#5B1A7E]">Total a pagar</span>
              <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                {pricing.buyerTotal === 0
                  ? "Gratuito"
                  : formatCurrencyBRL(pricing.buyerTotal)}
              </span>
            </div>
          </div>

          {pricing.buyerTotal > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {(["pix", "credit_card", "boleto"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`h-9 rounded-full border-2 text-xs font-bold cursor-pointer ${
                    paymentMethod === m
                      ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                      : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                  }`}
                >
                  {m === "pix" ? "PIX" : m === "credit_card" ? "Cartão" : "Boleto"}
                </button>
              ))}
            </div>
          )}

          {isLoggedIn ? (
            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              {pricing.buyerTotal === 0
                ? "Garantir ingresso gratuito"
                : `Comprar ingresso (${formatCurrencyBRL(pricing.buyerTotal)})`}
            </Button>
          ) : (
            <Link
              href="/entrar"
              className="bg-brand-orange-gradient flex h-11 w-full items-center justify-center rounded-full text-sm font-bold text-white"
            >
              Entrar para garantir ingresso
            </Link>
          )}
        </>
      )}
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  HeartPulse,
  PawPrint,
  User,
} from "lucide-react";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { formatPetSizeLabel } from "@/lib/pet-sizes";
import { Button } from "@/components/ui/Button";

export interface BookingService {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
  serves_at_home: boolean;
  pet_size?: string | null;
}

export interface BookingPet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  size?: string | null;
}

export interface BookingStaff {
  id: string;
  name: string;
  role_title: string | null;
}

interface SlotOption {
  time: string;
  startsAt: string;
  endsAt: string;
}

export function BookingFlow({
  providerId,
  providerName,
  providerSlug,
  services,
  pets,
  staff,
  initialServiceId,
  freeCancellationHours,
  lateRefundPercent,
}: {
  providerId: string;
  providerName: string;
  providerSlug: string;
  services: BookingService[];
  pets: BookingPet[];
  staff: BookingStaff[];
  initialServiceId?: string;
  freeCancellationHours: number;
  lateRefundPercent: number;
}) {
  const router = useRouter();

  const [serviceId, setServiceId] = useState(
    (initialServiceId && services.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : services[0]?.id) ?? ""
  );
  const [petId, setPetId] = useState(pets[0]?.id ?? "");
  const [staffId, setStaffId] = useState<string>("any");
  const [date, setDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsMessage, setSlotsMessage] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);
  const [shareHealthCard, setShareHealthCard] = useState(false);
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "credit_card">(
    "pix"
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const selectedService = services.find((s) => s.id === serviceId);
  const selectedPet = pets.find((p) => p.id === petId);
  const servicePetSize = selectedService?.pet_size || "all";
  const petSizeMismatch = Boolean(
    selectedService &&
      selectedPet &&
      servicePetSize !== "all" &&
      selectedPet.size &&
      selectedPet.size !== servicePetSize
  );

  useEffect(() => {
    if (!serviceId || !date) return;
    let active = true;
    setSlotsLoading(true);
    setSelectedSlot(null);
    setSlotsMessage(null);

    const qs = new URLSearchParams({
      providerId,
      serviceId,
      date,
      staffId,
    });

    fetch(`/api/appointments/slots?${qs.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSlots(data.slots ?? []);
        setSlotsMessage(data.message ?? null);
      })
      .catch(() => {
        if (!active) return;
        setSlots([]);
        setSlotsMessage("Não foi possível carregar os horários disponíveis.");
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [providerId, serviceId, date, staffId]);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!serviceId) {
      setError("Escolha um serviço.");
      return;
    }
    if (!petId) {
      setError("Selecione o pet que será atendido.");
      return;
    }
    if (petSizeMismatch && selectedService && selectedPet) {
      setError(
        `Este serviço é exclusivo para ${formatPetSizeLabel(
          servicePetSize
        )}, mas ${selectedPet.name} está cadastrado como ${formatPetSizeLabel(
          selectedPet.size
        )}. Escolha o serviço compatível com o porte do seu pet.`
      );
      return;
    }
    if (!selectedSlot) {
      setError("Escolha um horário livre.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider_id: providerId,
          service_id: serviceId,
          pet_id: petId,
          staff_id: staff.length > 0 ? staffId : null,
          starts_at: selectedSlot.startsAt,
          notes,
          share_health_card: shareHealthCard,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Não foi possível confirmar o agendamento.");
        setSubmitting(false);
        return;
      }

      const appointmentId = payload.appointment.id as string;

      // Gera pagamento PIX ou Cartão com Split automático
      const payRes = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference_type: "appointment",
          reference_id: appointmentId,
          method: paymentMethod,
        }),
      });
      const payData = await payRes.json();

      if (payRes.ok && payData.payment?.id) {
        router.push(`/pagamento/${payData.payment.id}`);
        router.refresh();
        return;
      }

      setSuccessId(appointmentId);
      router.refresh();
    } catch {
      setError("Erro de conexão ao confirmar agendamento.");
      setSubmitting(false);
    }
  }

  if (successId) {
    return (
      <div className="card-axpet mx-auto max-w-xl p-8 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22A861]/15 text-[#22A861]">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <h2 className="font-display mt-4 text-3xl font-extrabold text-[#5B1A7E]">
          Agendamento solicitado!
        </h2>
        <p className="mt-2 text-sm text-[#6E6A78]">
          Seu pedido foi enviado para <strong>{providerName}</strong>. Você será
          notificado assim que o profissional confirmar.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/agenda"
            className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
          >
            Ver minha agenda
          </Link>
          <Link
            href={`/profissional/${providerSlug}`}
            className="inline-flex h-11 items-center rounded-full bg-[#EFE6F7] px-6 text-sm font-bold text-[#5B1A7E]"
          >
            Voltar para a página
          </Link>
        </div>
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <div className="card-axpet mx-auto max-w-xl p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE6F7] text-[#FF7A00]">
          <PawPrint className="h-7 w-7" />
        </span>
        <h2 className="font-display mt-4 text-2xl font-extrabold text-[#5B1A7E]">
          Cadastre um pet antes de agendar
        </h2>
        <p className="mt-2 text-sm text-[#6E6A78]">
          Para marcar um horário em <strong>{providerName}</strong>, precisamos
          saber qual pet será atendido.
        </p>
        <Link
          href="/perfil/pets/novo"
          className="bg-brand-orange-gradient mt-5 inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
        >
          Cadastrar meu pet agora
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleConfirm} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-4 text-sm font-semibold text-[#E5484D]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Serviço */}
        <section className="card-axpet p-5">
          <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            1. Escolha o serviço
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {services.map((srv) => {
              const active = srv.id === serviceId;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setServiceId(srv.id)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-[#FF7A00] bg-[#FFF7EE]"
                      : "border-[#5B1A7E]/15 bg-white hover:border-[#5B1A7E]/40"
                  )}
                >
                  <span className="font-display text-base font-extrabold text-[#5B1A7E]">
                    {srv.name}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="text-[#FF7A00]">
                      {formatCurrencyBRL(srv.price)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#6E6A78]">
                      <Clock className="h-3.5 w-3.5" />
                      {srv.duration_minutes} min
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Pet + Compartilhar carteirinha */}
        <section className="card-axpet p-5">
          <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            2. Qual pet será atendido?
          </h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {pets.map((p) => {
              const active = p.id === petId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPetId(p.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all cursor-pointer",
                    active
                      ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                      : "border-[#5B1A7E]/15 bg-white text-[#3D0F57]"
                  )}
                >
                  <PawPrint className="h-4 w-4 text-[#FF7A00]" />
                  {p.name}
                  {p.breed ? ` (${p.breed})` : ""}
                </button>
              );
            })}
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#22A861]/25 bg-[#22A861]/5 px-4 py-3 text-xs font-bold text-[#22A861]">
            <input
              type="checkbox"
              checked={shareHealthCard}
              onChange={(e) => setShareHealthCard(e.target.checked)}
              className="h-4 w-4 accent-[#22A861]"
            />
            <HeartPulse className="h-4 w-4 shrink-0" />
            Compartilhar carteirinha de saúde do pet (vacinas e alergias) neste
            agendamento
          </label>
        </section>

        {/* 3. Profissional da equipe (se Empresa tiver funcionários) */}
        {staff.length > 0 && (
          <section className="card-axpet p-5">
            <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
              3. Preferência de profissional
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStaffId("any")}
                className={cn(
                  "rounded-full border-2 px-4 py-2 text-xs font-bold cursor-pointer",
                  staffId === "any"
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#3D0F57]"
                )}
              >
                Sem preferência (primeiro disponível)
              </button>
              {staff.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setStaffId(m.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-bold cursor-pointer",
                    staffId === m.id
                      ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                      : "border-[#5B1A7E]/15 bg-white text-[#3D0F57]"
                  )}
                >
                  <User className="h-3.5 w-3.5 text-[#FF7A00]" />
                  {m.name}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 4. Data e Horário */}
        <section className="card-axpet p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[#5B1A7E]">
            <Calendar className="h-5 w-5 text-[#FF7A00]" />
            {staff.length > 0 ? "4" : "3"}. Escolha o dia e horário livre
          </h2>

          <div className="mt-3 max-w-xs">
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm font-bold text-[#3D0F57]"
            />
          </div>

          <div className="mt-4">
            {slotsLoading ? (
              <p className="text-sm font-semibold text-[#6E6A78]">
                Buscando horários livres...
              </p>
            ) : slots.length === 0 ? (
              <p className="rounded-2xl bg-[#FBF8FD] p-4 text-sm text-[#6E6A78]">
                {slotsMessage ||
                  "Nenhum horário livre nesta data. Tente selecionar outro dia."}
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {slots.map((slot) => {
                  const active = selectedSlot?.startsAt === slot.startsAt;
                  return (
                    <button
                      key={slot.startsAt}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={cn(
                        "h-10 rounded-full text-sm font-bold transition-all cursor-pointer",
                        active
                          ? "bg-brand-orange-gradient text-white shadow-sm"
                          : "border border-[#5B1A7E]/20 bg-white text-[#5B1A7E] hover:bg-[#EFE6F7]"
                      )}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Observações */}
        <section className="card-axpet p-5">
          <label className="font-display block text-lg font-extrabold text-[#5B1A7E]">
            Observações para o profissional (opcional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex.: Thor tem medo de secador muito alto, usar água morna..."
            className="mt-2 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </section>
      </div>

      {/* Resumo lateral */}
      <aside className="space-y-4">
        <div className="card-axpet sticky top-20 space-y-4 p-6">
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Resumo do agendamento
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#6E6A78]">Local</span>
              <span className="font-bold text-[#3D0F57]">{providerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6A78]">Serviço</span>
              <span className="font-bold text-[#3D0F57]">
                {selectedService?.name ?? "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6A78]">Data / Hora</span>
              <span className="font-bold text-[#3D0F57]">
                {selectedSlot ? `${date.split("-").reverse().join("/")} às ${selectedSlot.time}` : "Selecione"}
              </span>
            </div>
            <hr className="border-[#5B1A7E]/10" />
            <div className="flex items-center justify-between text-base">
              <span className="font-bold text-[#5B1A7E]">Total</span>
              <span className="font-display text-2xl font-extrabold text-[#FF7A00]">
                {selectedService ? formatCurrencyBRL(selectedService.price) : "—"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#EFE6F7]/70 p-3 text-xs text-[#5B1A7E]">
            {freeCancellationHours > 0
              ? `Cancelamento gratuito até ${freeCancellationHours}h antes. Fora do prazo, reembolso de ${lateRefundPercent}%.`
              : "Cancelamento gratuito a qualquer momento conforme política atual."}
          </div>

          {petSizeMismatch && selectedPet && (
            <div className="rounded-2xl border border-[#E5484D]/40 bg-[#E5484D]/10 p-3 text-xs font-bold text-[#E5484D]">
              ⚠️ Este serviço é exclusivo para{" "}
              {formatPetSizeLabel(servicePetSize)}, mas {selectedPet.name} está
              cadastrado como {formatPetSizeLabel(selectedPet.size)}. Selecione
              outro serviço ou atualize o porte do pet.
            </div>
          )}

          <p className="rounded-2xl border border-[#FFB800]/40 bg-[#FFF9EB] p-3 text-[11px] leading-relaxed text-[#4A2B00]">
            ⚖️ <strong>Conferência de porte na chegada:</strong> o porte/peso do
            pet é conferido pelo profissional na recepção. Em caso de
            divergência, o estabelecimento poderá ajustar o serviço e cobrar a
            diferença no local.
          </p>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#3D0F57]">
              Forma de pagamento:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("pix")}
                className={cn(
                  "h-10 rounded-full border-2 text-xs font-bold cursor-pointer",
                  paymentMethod === "pix"
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                )}
              >
                PIX (instantâneo)
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("credit_card")}
                className={cn(
                  "h-10 rounded-full border-2 text-xs font-bold cursor-pointer",
                  paymentMethod === "credit_card"
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                )}
              >
                Cartão de Crédito
              </button>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={submitting}
            disabled={!selectedSlot || petSizeMismatch}
          >
            Confirmar e ir para pagamento
          </Button>
        </div>
      </aside>
    </form>
  );
}

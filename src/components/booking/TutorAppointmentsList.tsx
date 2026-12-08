"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  PawPrint,
  Star,
  Store,
  XCircle,
} from "lucide-react";
import {
  APPOINTMENT_STATUS_META,
  formatDateTimeBR,
} from "@/lib/appointment-labels";
import { formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface TutorAppointmentItem {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  price_total: number;
  notes: string | null;
  cancellation_reason: string | null;
  provider_name: string;
  provider_slug: string;
  service_name: string;
  pet_name: string;
  staff_name: string | null;
}

export function TutorAppointmentsList({
  initialItems,
  freeCancellationHours,
  lateRefundPercent,
}: {
  initialItems: TutorAppointmentItem[];
  freeCancellationHours: number;
  lateRefundPercent: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel(id: string) {
    setCancellingId(id);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/appointments/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Não foi possível cancelar.");
        return;
      }

      setItems((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                status: "cancelled",
                cancellation_reason: payload.policyMessage ?? "Cancelado",
              }
            : a
        )
      );
      setConfirmCancelId(null);
      setFeedback(payload.policyMessage || "Agendamento cancelado.");
      router.refresh();
    } catch {
      setError("Erro de conexão ao cancelar agendamento.");
    } finally {
      setCancellingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="card-axpet p-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE6F7] text-[#FF7A00]">
          <Calendar className="h-7 w-7" />
        </span>
        <h2 className="font-display mt-4 text-2xl font-extrabold text-[#5B1A7E]">
          Nenhum agendamento ainda
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Que tal marcar o banho, passeio ou consulta do seu pet agora?
        </p>
        <Link
          href="/servicos"
          className="bg-brand-orange-gradient mt-5 inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
        >
          Buscar serviços
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {items.map((item) => {
        const meta =
          APPOINTMENT_STATUS_META[item.status] ??
          APPOINTMENT_STATUS_META.pending_confirmation;
        const canCancel = ["pending_confirmation", "confirmed"].includes(
          item.status
        );

        return (
          <div
            key={item.id}
            className="card-axpet flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D0F57]">
                  <Calendar className="h-3.5 w-3.5 text-[#FF7A00]" />
                  {formatDateTimeBR(item.starts_at)}
                </span>
              </div>

              <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
                {item.service_name}
              </h3>

              <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#6E6A78]">
                <Link
                  href={`/profissional/${item.provider_slug}`}
                  className="inline-flex items-center gap-1 text-[#5B1A7E] hover:underline"
                >
                  <Store className="h-3.5 w-3.5 text-[#FF7A00]" />
                  {item.provider_name}
                </Link>
                <span className="inline-flex items-center gap-1">
                  <PawPrint className="h-3.5 w-3.5 text-[#FF7A00]" />
                  Pet: {item.pet_name}
                </span>
                {item.staff_name && <span>Profissional: {item.staff_name}</span>}
              </div>

              {item.notes && (
                <p className="text-xs text-[#6E6A78]">Obs.: {item.notes}</p>
              )}
              {item.cancellation_reason && item.status === "cancelled" && (
                <p className="text-xs font-semibold text-[#E5484D]">
                  {item.cancellation_reason}
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                {formatCurrencyBRL(item.price_total)}
              </span>

              {item.status === "completed" && (
                <Link
                  href={`/avaliar/servico/${item.id}`}
                  className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white shadow-sm"
                >
                  <Star className="h-3.5 w-3.5 fill-white" />
                  Avaliar atendimento
                </Link>
              )}

              {canCancel && confirmCancelId !== item.id && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmCancelId(item.id)}
                  className="text-[#E5484D] hover:bg-[#E5484D]/10"
                >
                  <XCircle className="h-4 w-4" />
                  Cancelar
                </Button>
              )}

              {canCancel && confirmCancelId === item.id && (
                <div className="max-w-xs space-y-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/5 p-3 text-right">
                  <p className="text-[11px] font-semibold text-[#3D0F57]">
                    {freeCancellationHours > 0
                      ? `Gratuito até ${freeCancellationHours}h antes; fora do prazo, reembolso de ${lateRefundPercent}%.`
                      : "Cancelamento gratuito."}
                  </p>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmCancelId(null)}
                    >
                      Voltar
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={cancellingId === item.id}
                      onClick={() => handleCancel(item.id)}
                    >
                      Confirmar cancelamento
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

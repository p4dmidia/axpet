"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  HeartPulse,
  PawPrint,
  User,
  XCircle,
} from "lucide-react";
import {
  APPOINTMENT_STATUS_META,
  formatDateTimeBR,
} from "@/lib/appointment-labels";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface ProviderAppointmentItem {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  price_total: number;
  provider_amount: number;
  commission_percent: number;
  notes: string | null;
  share_health_card: boolean;
  tutor_name: string;
  tutor_phone: string | null;
  pet_id: string;
  pet_name: string;
  pet_breed: string | null;
  service_name: string;
  staff_name: string | null;
  health_records: { title: string; record_type: string; details: string | null }[];
}

const TABS = [
  { id: "all", label: "Todos" },
  { id: "pending_confirmation", label: "Pendentes" },
  { id: "confirmed", label: "Confirmados" },
  { id: "completed", label: "Concluídos" },
  { id: "cancelled", label: "Cancelados" },
];

export function ProviderAgendaManager({
  initialItems,
}: {
  initialItems: ProviderAppointmentItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [tab, setTab] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedHealthId, setExpandedHealthId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered =
    tab === "all" ? items : items.filter((item) => item.status === tab);

  async function runAction(id: string, action: "confirm" | "complete" | "cancel") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Não foi possível atualizar o agendamento.");
        return;
      }

      setItems((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: payload.status } : a))
      );
      router.refresh();
    } catch {
      setError("Erro de conexão ao atualizar agendamento.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer",
              tab === t.id
                ? "bg-[#5B1A7E] text-white"
                : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
          Nenhum agendamento nesta aba no momento.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const meta =
              APPOINTMENT_STATUS_META[item.status] ??
              APPOINTMENT_STATUS_META.pending_confirmation;

            return (
              <div key={item.id} className="card-axpet space-y-3 p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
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
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-[#FF7A00]" />
                        Tutor: {item.tutor_name}
                        {item.tutor_phone ? ` (${item.tutor_phone})` : ""}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <PawPrint className="h-3.5 w-3.5 text-[#FF7A00]" />
                        Pet: {item.pet_name}
                        {item.pet_breed ? ` • ${item.pet_breed}` : ""}
                      </span>
                      {item.staff_name && (
                        <span>Atendente: {item.staff_name}</span>
                      )}
                    </div>

                    {item.notes && (
                      <p className="text-xs text-[#6E6A78]">
                        Obs. do tutor: {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <div className="text-left sm:text-right">
                      <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                        {formatCurrencyBRL(item.price_total)}
                      </span>
                      <p className="text-[11px] font-semibold text-[#6E6A78]">
                        Repasse estimado:{" "}
                        {formatCurrencyBRL(item.provider_amount)} (comissão{" "}
                        {item.commission_percent}%)
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {item.status === "pending_confirmation" && (
                        <Button
                          type="button"
                          size="sm"
                          loading={busyId === item.id}
                          onClick={() => runAction(item.id, "confirm")}
                        >
                          <Check className="h-4 w-4" />
                          Confirmar
                        </Button>
                      )}
                      {item.status === "confirmed" && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          loading={busyId === item.id}
                          onClick={() => runAction(item.id, "complete")}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Concluir
                        </Button>
                      )}
                      {["pending_confirmation", "confirmed"].includes(
                        item.status
                      ) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          loading={busyId === item.id}
                          onClick={() => runAction(item.id, "cancel")}
                          className="text-[#E5484D] hover:bg-[#E5484D]/10"
                        >
                          <XCircle className="h-4 w-4" />
                          Cancelar
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Carteirinha compartilhada pelo tutor */}
                {item.share_health_card && (
                  <div className="border-t border-[#5B1A7E]/10 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHealthId(
                          expandedHealthId === item.id ? null : item.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22A861] hover:underline cursor-pointer"
                    >
                      <HeartPulse className="h-4 w-4" />
                      {expandedHealthId === item.id
                        ? "Ocultar carteirinha de saúde do pet"
                        : `Ver carteirinha de saúde de ${item.pet_name} (${item.health_records.length} registros)`}
                    </button>

                    {expandedHealthId === item.id && (
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {item.health_records.length === 0 ? (
                          <p className="text-xs text-[#6E6A78]">
                            Nenhum registro cadastrado na carteirinha ainda.
                          </p>
                        ) : (
                          item.health_records.map((rec, i) => (
                            <div
                              key={i}
                              className="rounded-xl bg-[#FBF8FD] p-3 text-xs"
                            >
                              <p className="font-bold text-[#5B1A7E]">
                                {rec.title}
                              </p>
                              {rec.details && (
                                <p className="text-[#6E6A78]">{rec.details}</p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

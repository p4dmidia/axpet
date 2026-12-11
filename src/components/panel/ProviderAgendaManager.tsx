"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  HeartPulse,
  Paperclip,
  PawPrint,
  Plus,
  ShieldAlert,
  Stethoscope,
  Upload,
  User,
  X,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  APPOINTMENT_STATUS_META,
  formatDateTimeBR,
} from "@/lib/appointment-labels";
import {
  formatDateBR,
  HEALTH_RECORD_LABELS,
  type HealthRecordType,
} from "@/lib/pet-labels";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface ProviderHealthRecord {
  id: string;
  title: string;
  record_type: string;
  details: string | null;
  record_date: string;
  attachment_url: string | null;
  provider_name: string | null;
}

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
  pet_birth_date: string | null;
  pet_health_notes: string | null;
  service_name: string;
  staff_name: string | null;
  health_records: ProviderHealthRecord[];
}

const ALLOWED_DOC_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const TABS = [
  { id: "all", label: "Todos" },
  { id: "pending_confirmation", label: "Pendentes" },
  { id: "confirmed", label: "Confirmados" },
  { id: "completed", label: "Concluídos" },
  { id: "cancelled", label: "Cancelados" },
];

export function ProviderAgendaManager({
  userId,
  providerId,
  providerName,
  initialItems,
}: {
  userId: string;
  providerId: string;
  providerName: string;
  initialItems: ProviderAppointmentItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [tab, setTab] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedHealthId, setExpandedHealthId] = useState<string | null>(null);
  const [openingRecordId, setOpeningRecordId] = useState<string | null>(null);

  // Formulário de lançamento no prontuário do pet pelo profissional
  const [addingForApptId, setAddingForApptId] = useState<string | null>(null);
  const [recType, setRecType] = useState<HealthRecordType>("procedure");
  const [recTitle, setRecTitle] = useState("");
  const [recDetails, setRecDetails] = useState("");
  const [recNextDue, setRecNextDue] = useState("");
  const [recFile, setRecFile] = useState<File | null>(null);
  const [savingRecord, setSavingRecord] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered =
    tab === "all" ? items : items.filter((item) => item.status === tab);

  async function runAction(id: string, action: "confirm" | "complete" | "cancel") {
    setBusyId(id);
    setError(null);
    setSuccess(null);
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

  async function handleOpenAttachment(petId: string, recordId: string) {
    setOpeningRecordId(recordId);
    setError(null);
    try {
      const res = await fetch(
        `/api/pets/${petId}/records/${recordId}/attachment`
      );
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || "Não foi possível abrir o anexo.");
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Erro de conexão ao abrir anexo.");
    } finally {
      setOpeningRecordId(null);
    }
  }

  function openAddRecordForm(apptId: string) {
    setAddingForApptId(apptId);
    setRecType("procedure");
    setRecTitle("");
    setRecDetails("");
    setRecNextDue("");
    setRecFile(null);
    setError(null);
    setSuccess(null);
  }

  async function handleSaveProviderRecord(
    e: React.FormEvent,
    item: ProviderAppointmentItem
  ) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (recTitle.trim().length < 2) {
      setError("Informe o título do procedimento, remédio ou exame.");
      return;
    }

    setSavingRecord(true);
    try {
      const supabase = createClient();
      let attachmentPath: string | null = null;

      if (recFile) {
        const ext =
          recFile.type === "application/pdf"
            ? "pdf"
            : recFile.type === "image/png"
            ? "png"
            : recFile.type === "image/webp"
            ? "webp"
            : "jpg";
        const filePath = `${userId}/${item.pet_id}/prof-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("pet-docs")
          .upload(filePath, recFile, {
            contentType: recFile.type,
            upsert: false,
          });
        if (upErr) {
          setError("Erro ao enviar anexo: " + upErr.message);
          setSavingRecord(false);
          return;
        }
        attachmentPath = filePath;
      }

      const todayStr = new Date().toISOString().slice(0, 10);
      const { data: created, error: insErr } = await supabase
        .from("pet_health_records")
        .insert({
          pet_id: item.pet_id,
          record_type: recType,
          title: recTitle.trim(),
          details: recDetails.trim(),
          record_date: todayStr,
          next_due_date:
            (recType === "vaccine" || recType === "dewormer") && recNextDue
              ? recNextDue
              : null,
          attachment_url: attachmentPath,
          added_by_user_id: userId,
          added_by_provider_id: providerId,
          appointment_id: item.id,
        })
        .select(
          "id, title, record_type, details, record_date, attachment_url"
        )
        .single();

      if (insErr || !created) {
        setError(
          "Não foi possível salvar no prontuário: " + (insErr?.message ?? "")
        );
        setSavingRecord(false);
        return;
      }

      const newRec: ProviderHealthRecord = {
        id: created.id,
        title: created.title,
        record_type: created.record_type,
        details: created.details,
        record_date: created.record_date,
        attachment_url: created.attachment_url,
        provider_name: providerName,
      };

      setItems((prev) =>
        prev.map((a) =>
          a.pet_id === item.pet_id
            ? { ...a, health_records: [newRec, ...a.health_records] }
            : a
        )
      );
      setAddingForApptId(null);
      setExpandedHealthId(item.id);
      setSuccess(
        `Registro salvo na ficha de ${item.pet_name}! O tutor já pode visualizar na carteirinha.`
      );
      router.refresh();
    } catch {
      setError("Erro de conexão ao registrar no prontuário.");
    } finally {
      setSavingRecord(false);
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
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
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
            const canAddRecord =
              item.status === "confirmed" || item.status === "completed";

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
                        {item.pet_birth_date
                          ? ` • Nasc.: ${formatDateBR(item.pet_birth_date)}`
                          : ""}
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

                    {item.pet_health_notes && (
                      <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#FFB800]/40 bg-[#FFF7E6] p-2.5 text-xs text-[#7A5200]">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7A00]" />
                        <div>
                          <span className="font-extrabold">
                            Atenção especialista ({item.pet_name}):{" "}
                          </span>
                          <span>{item.pet_health_notes}</span>
                        </div>
                      </div>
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

                {/* Prontuário / Carteirinha + Lançamento pelo profissional */}
                {(item.share_health_card || canAddRecord) && (
                  <div className="space-y-3 border-t border-[#5B1A7E]/10 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {item.share_health_card ? (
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
                            ? "Ocultar prontuário do pet"
                            : `Ver prontuário de ${item.pet_name} (${item.health_records.length} registros)`}
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#6E6A78]">
                          Histórico anterior não compartilhado pelo tutor
                        </span>
                      )}

                      {canAddRecord && (
                        <button
                          type="button"
                          onClick={() =>
                            addingForApptId === item.id
                              ? setAddingForApptId(null)
                              : openAddRecordForm(item.id)
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-1.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
                        >
                          {addingForApptId === item.id ? (
                            <>
                              <X className="h-3.5 w-3.5" />
                              Fechar lançamento
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              Registrar procedimento / remédio na ficha
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Formulário do profissional para lançar na ficha do pet */}
                    {addingForApptId === item.id && (
                      <form
                        onSubmit={(e) => handleSaveProviderRecord(e, item)}
                        className="space-y-3 rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-4"
                      >
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#5B1A7E]">
                          <Stethoscope className="h-4 w-4 text-[#FF7A00]" />
                          Novo lançamento no prontuário de {item.pet_name}
                        </p>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <select
                            value={recType}
                            onChange={(e) =>
                              setRecType(e.target.value as HealthRecordType)
                            }
                            className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
                          >
                            <option value="procedure">Procedimento</option>
                            <option value="medication">Remédio / Receita</option>
                            <option value="vaccine">Vacina aplicada</option>
                            <option value="dewormer">Vermífugo aplicado</option>
                            <option value="exam">Exame / Laudo</option>
                            <option value="note">Observação clínica</option>
                          </select>

                          <input
                            type="text"
                            value={recTitle}
                            onChange={(e) => setRecTitle(e.target.value)}
                            placeholder={
                              HEALTH_RECORD_LABELS[recType]?.placeholder ||
                              "Título do registro"
                            }
                            className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs sm:col-span-2"
                          />
                        </div>

                        {(recType === "vaccine" || recType === "dewormer") && (
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#3D0F57]">
                              Próxima dose / reforço (opcional)
                            </label>
                            <input
                              type="date"
                              value={recNextDue}
                              onChange={(e) => setRecNextDue(e.target.value)}
                              className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
                            />
                          </div>
                        )}

                        <textarea
                          rows={2}
                          value={recDetails}
                          onChange={(e) => setRecDetails(e.target.value)}
                          placeholder="Dosagem, orientações pós-atendimento, lote ou observações..."
                          className="w-full rounded-xl border border-[#5B1A7E]/20 bg-white p-3 text-xs"
                        />

                        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[#5B1A7E]/25 bg-white px-3 py-2 text-xs font-bold text-[#5B1A7E]">
                          <span className="flex items-center gap-1.5">
                            <Upload className="h-3.5 w-3.5 text-[#FF7A00]" />
                            {recFile
                              ? recFile.name
                              : "Anexar receita ou laudo (opcional — PDF ou imagem até 10MB)"}
                          </span>
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = "";
                              if (!f) return;
                              if (!ALLOWED_DOC_MIMES.includes(f.type)) {
                                setError("Envie PDF, JPG, PNG ou WebP.");
                                return;
                              }
                              if (f.size > 10 * 1024 * 1024) {
                                setError("Máximo 10 MB.");
                                return;
                              }
                              setRecFile(f);
                            }}
                          />
                        </label>

                        <div className="flex items-center gap-2">
                          <Button
                            type="submit"
                            size="sm"
                            loading={savingRecord}
                          >
                            Salvar na ficha do pet
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setAddingForApptId(null)}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </form>
                    )}

                    {/* Lista de registros compartilhados */}
                    {item.share_health_card &&
                      expandedHealthId === item.id && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {item.health_records.length === 0 ? (
                            <p className="text-xs text-[#6E6A78]">
                              Nenhum registro cadastrado na carteirinha ainda.
                            </p>
                          ) : (
                            item.health_records.map((rec) => {
                              const recMeta =
                                HEALTH_RECORD_LABELS[rec.record_type] ??
                                HEALTH_RECORD_LABELS.note;
                              return (
                                <div
                                  key={rec.id}
                                  className="space-y-1 rounded-xl bg-[#FBF8FD] p-3 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${recMeta.badgeClass}`}
                                    >
                                      {recMeta.label}
                                    </span>
                                    <span className="text-[11px] text-[#6E6A78]">
                                      {formatDateBR(rec.record_date)}
                                    </span>
                                    {rec.provider_name && (
                                      <span className="rounded-full bg-[#5B1A7E]/10 px-2 py-0.5 text-[10px] font-bold text-[#5B1A7E]">
                                        Por {rec.provider_name}
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-bold text-[#5B1A7E]">
                                    {rec.title}
                                  </p>
                                  {rec.details && (
                                    <p className="text-[#6E6A78]">
                                      {rec.details}
                                    </p>
                                  )}
                                  {rec.attachment_url && (
                                    <button
                                      type="button"
                                      disabled={openingRecordId === rec.id}
                                      onClick={() =>
                                        handleOpenAttachment(
                                          item.pet_id,
                                          rec.id
                                        )
                                      }
                                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF7A00] hover:underline cursor-pointer"
                                    >
                                      <Paperclip className="h-3 w-3" />
                                      {openingRecordId === rec.id
                                        ? "Abrindo..."
                                        : "Ver anexo"}
                                      <ExternalLink className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              );
                            })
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

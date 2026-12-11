"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Paperclip,
  Pill,
  Plus,
  Scale,
  ShieldAlert,
  Stethoscope,
  Syringe,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  formatDateBR,
  HEALTH_RECORD_LABELS,
  type HealthRecordType,
} from "@/lib/pet-labels";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface HealthRecordItem {
  id: string;
  record_type: HealthRecordType;
  title: string;
  details: string | null;
  value_numeric: number | null;
  record_date: string;
  next_due_date: string | null;
  attachment_url: string | null;
  added_by_provider_id: string | null;
  provider_name: string | null;
}

const ALLOWED_DOC_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const TYPE_OPTIONS: {
  id: "all" | HealthRecordType;
  label: string;
}[] = [
  { id: "all", label: "Todos" },
  { id: "vaccine", label: "Vacinas" },
  { id: "dewormer", label: "Vermífugos" },
  { id: "medication", label: "Remédios" },
  { id: "procedure", label: "Procedimentos" },
  { id: "exam", label: "Exames" },
  { id: "weight", label: "Peso" },
  { id: "allergy", label: "Alergias" },
  { id: "note", label: "Observações" },
];

export function HealthCardManager({
  userId,
  petId,
  petName,
  healthNotes,
  initialRecords,
}: {
  userId: string;
  petId: string;
  petName: string;
  healthNotes: string;
  initialRecords: HealthRecordItem[];
}) {
  const router = useRouter();
  const [records, setRecords] = useState<HealthRecordItem[]>(initialRecords);
  const [filter, setFilter] = useState<"all" | HealthRecordType>("all");
  const [showCreateForm, setShowCreateForm] = useState(
    initialRecords.length === 0
  );

  // Formulário novo registro
  const [recordType, setRecordType] = useState<HealthRecordType>("vaccine");
  const [title, setTitle] = useState("");
  const [recordDate, setRecordDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nextDueDate, setNextDueDate] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [details, setDetails] = useState("");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered =
    filter === "all"
      ? records
      : records.filter((r) => r.record_type === filter);

  const vaccinesCount = records.filter((r) => r.record_type === "vaccine").length;
  const dewormersCount = records.filter(
    (r) => r.record_type === "dewormer"
  ).length;
  const examsAndMedsCount = records.filter((r) =>
    ["exam", "medication", "procedure"].includes(r.record_type)
  ).length;
  const latestWeight = records.find(
    (r) => r.record_type === "weight" && r.value_numeric != null
  );

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_DOC_MIMES.includes(file.type)) {
      setError("Formato inválido. Envie PDF, JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("O arquivo deve ter no máximo 10 MB.");
      return;
    }
    setError(null);
    setAttachmentFile(file);
  }

  async function handleOpenAttachment(recordId: string) {
    setOpeningId(recordId);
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
      setOpeningId(null);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (title.trim().length < 2) {
      setError("Informe um título para o registro.");
      return;
    }

    let numericValue: number | null = null;
    if (recordType === "weight") {
      const parsed = Number(weightKg.replace(",", "."));
      if (!weightKg || Number.isNaN(parsed) || parsed <= 0) {
        setError("Informe um peso válido em kg (ex.: 12.5).");
        return;
      }
      numericValue = parsed;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      let attachmentPath: string | null = null;
      if (attachmentFile) {
        const ext =
          attachmentFile.type === "application/pdf"
            ? "pdf"
            : attachmentFile.type === "image/png"
            ? "png"
            : attachmentFile.type === "image/webp"
            ? "webp"
            : "jpg";
        const filePath = `${userId}/${petId}/doc-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("pet-docs")
          .upload(filePath, attachmentFile, {
            contentType: attachmentFile.type,
            upsert: false,
          });
        if (upErr) {
          setError("Erro ao enviar anexo: " + upErr.message);
          setSaving(false);
          return;
        }
        attachmentPath = filePath;
      }

      const { data: inserted, error: insertErr } = await supabase
        .from("pet_health_records")
        .insert({
          pet_id: petId,
          record_type: recordType,
          title: title.trim(),
          details: details.trim(),
          value_numeric: numericValue,
          record_date: recordDate,
          next_due_date:
            (recordType === "vaccine" || recordType === "dewormer") &&
            nextDueDate
              ? nextDueDate
              : null,
          attachment_url: attachmentPath,
          added_by_user_id: userId,
        })
        .select(
          "id, record_type, title, details, value_numeric, record_date, next_due_date, attachment_url, added_by_provider_id"
        )
        .single();

      if (insertErr || !inserted) {
        setError("Erro ao salvar registro: " + (insertErr?.message ?? ""));
        setSaving(false);
        return;
      }

      const newItem: HealthRecordItem = {
        id: inserted.id,
        record_type: inserted.record_type as HealthRecordType,
        title: inserted.title,
        details: inserted.details,
        value_numeric: inserted.value_numeric,
        record_date: inserted.record_date,
        next_due_date: inserted.next_due_date,
        attachment_url: inserted.attachment_url,
        added_by_provider_id: inserted.added_by_provider_id,
        provider_name: null,
      };

      setRecords((prev) => [newItem, ...prev]);
      setTitle("");
      setDetails("");
      setNextDueDate("");
      setWeightKg("");
      setAttachmentFile(null);
      setShowCreateForm(false);
      setSuccess("Registro adicionado no prontuário!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao salvar registro.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from("pet_health_records")
        .delete()
        .eq("id", id)
        .eq("pet_id", petId);

      if (delErr) {
        setError("Não foi possível excluir o registro: " + delErr.message);
        setDeletingId(null);
        return;
      }

      setRecords((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } catch {
      setError("Erro de conexão ao excluir registro.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Informações relevantes para especialistas */}
      <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#5B1A7E]">
            <ShieldAlert className="h-4 w-4 text-[#FF7A00]" />
            Informações relevantes para especialistas
          </p>
          <Link
            href={`/perfil/pets/${petId}/editar`}
            className="text-xs font-bold text-[#FF7A00] hover:underline"
          >
            {healthNotes ? "Editar observações" : "Adicionar observações"}
          </Link>
        </div>
        {healthNotes ? (
          <p className="mt-1.5 text-sm whitespace-pre-line text-[#2B2B33]">
            {healthNotes}
          </p>
        ) : (
          <p className="mt-1 text-xs text-[#6E6A78]">
            Nenhuma observação especial cadastrada ainda (ex.: alergias graves,
            medo de secador, doenças crônicas ou restrições alimentares).
          </p>
        )}
      </div>

      {/* Resumo rápido */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#22A861]/15 text-[#22A861]">
            <Syringe className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Vacinas</p>
            <p className="font-display text-xl font-extrabold text-[#5B1A7E]">
              {vaccinesCount}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0EA5E9]/15 text-[#0369A1]">
            <Pill className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Vermífugos</p>
            <p className="font-display text-xl font-extrabold text-[#5B1A7E]">
              {dewormersCount}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF7A00]/15 text-[#FF7A00]">
            <Stethoscope className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Exames/Rem.</p>
            <p className="font-display text-xl font-extrabold text-[#5B1A7E]">
              {examsAndMedsCount}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#5B1A7E]">
            <Scale className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Último peso</p>
            <p className="font-display text-xl font-extrabold text-[#5B1A7E]">
              {latestWeight?.value_numeric
                ? `${Number(latestWeight.value_numeric).toFixed(1)} kg`
                : "—"}
            </p>
          </div>
        </div>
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

      {/* Formulário recolhível para adicionar novo item */}
      {showCreateForm && (
        <section className="card-axpet p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
              <Plus className="h-5 w-5 text-[#FF7A00]" />
              Adicionar registro no prontuário de {petName}
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-1.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          </div>

          <form onSubmit={handleAdd} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Tipo *
                </label>
                <select
                  value={recordType}
                  onChange={(e) =>
                    setRecordType(e.target.value as HealthRecordType)
                  }
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  <option value="vaccine">Vacina</option>
                  <option value="dewormer">Vermífugo</option>
                  <option value="medication">Remédio / Medicação</option>
                  <option value="procedure">Procedimento</option>
                  <option value="exam">Exame / Laudo</option>
                  <option value="weight">Peso (kg)</option>
                  <option value="allergy">Alergia</option>
                  <option value="note">Observação de saúde</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Título *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={HEALTH_RECORD_LABELS[recordType].placeholder}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Data *
                </label>
                <input
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              {(recordType === "vaccine" || recordType === "dewormer") && (
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                    Próxima dose / reforço (opcional)
                  </label>
                  <input
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {recordType === "weight" && (
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                    Peso em kg *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="Ex.: 14.5"
                    className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                Detalhes / dosagem / clínica (opcional)
              </label>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Informações adicionais úteis para você ou para o veterinário..."
                className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                Anexar exame, receita ou laudo (opcional — PDF ou foto até 10MB)
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 border-dashed border-[#5B1A7E]/25 bg-[#FBF8FD] px-4 py-3 hover:border-[#FF7A00]">
                <span className="flex items-center gap-2 text-xs font-bold text-[#5B1A7E]">
                  {attachmentFile ? (
                    <>
                      <Paperclip className="h-4 w-4 text-[#22A861]" />
                      {attachmentFile.name}
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 text-[#FF7A00]" />
                      Anexar PDF, JPG, PNG ou WebP
                    </>
                  )}
                </span>
                <span className="rounded-full bg-[#EFE6F7] px-3 py-1 text-[11px] font-bold text-[#5B1A7E]">
                  {attachmentFile ? "Trocar" : "Escolher arquivo"}
                </span>
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" loading={saving}>
                <Plus className="h-4 w-4" />
                Salvar no prontuário
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowCreateForm(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Filtros e histórico */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Histórico de saúde ({records.length})
          </h2>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setError(null);
              setSuccess(null);
              setShowCreateForm((prev) => !prev);
            }}
          >
            {showCreateForm ? (
              <>
                <X className="h-4 w-4" />
                Fechar formulário
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Adicionar registro
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                filter === opt.id
                  ? "bg-[#5B1A7E] text-white"
                  : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            <FileText className="mx-auto mb-2 h-7 w-7 text-[#5B1A7E]/40" />
            Nenhum registro encontrado nesta categoria.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const meta =
                HEALTH_RECORD_LABELS[item.record_type] ??
                HEALTH_RECORD_LABELS.note;
              return (
                <div
                  key={item.id}
                  className="card-axpet flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E6A78]">
                        <Calendar className="h-3.5 w-3.5 text-[#FF7A00]" />
                        {formatDateBR(item.record_date)}
                      </span>
                      {item.next_due_date && (
                        <span className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[11px] font-bold text-[#FF7A00]">
                          Próxima dose: {formatDateBR(item.next_due_date)}
                        </span>
                      )}
                      {item.value_numeric != null && (
                        <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                          {Number(item.value_numeric).toFixed(1)} kg
                        </span>
                      )}
                      {item.provider_name && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#5B1A7E]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                          <Stethoscope className="h-3 w-3" />
                          Adicionado por {item.provider_name}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                      {item.title}
                    </h3>
                    {item.details && (
                      <p className="text-sm text-[#6E6A78]">{item.details}</p>
                    )}
                    {item.attachment_url && (
                      <div className="pt-1">
                        <button
                          type="button"
                          disabled={openingId === item.id}
                          onClick={() => handleOpenAttachment(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer disabled:opacity-50"
                        >
                          <Paperclip className="h-3.5 w-3.5" />
                          {openingId === item.id
                            ? "Abrindo anexo..."
                            : "Ver exame / anexo"}
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={deletingId === item.id}
                    onClick={() => handleDelete(item.id)}
                    className="self-start text-[#E5484D] hover:bg-[#E5484D]/10 sm:self-center"
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

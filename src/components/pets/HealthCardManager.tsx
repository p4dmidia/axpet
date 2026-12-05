"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Plus,
  Scale,
  ShieldAlert,
  Syringe,
  Trash2,
  FileText,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateBR, HEALTH_RECORD_LABELS } from "@/lib/pet-labels";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface HealthRecordItem {
  id: string;
  record_type: "vaccine" | "weight" | "allergy" | "note";
  title: string;
  details: string | null;
  value_numeric: number | null;
  record_date: string;
  next_due_date: string | null;
}

const TYPE_OPTIONS: {
  id: "all" | "vaccine" | "weight" | "allergy" | "note";
  label: string;
}[] = [
  { id: "all", label: "Todos" },
  { id: "vaccine", label: "Vacinas" },
  { id: "weight", label: "Peso" },
  { id: "allergy", label: "Alergias" },
  { id: "note", label: "Observações" },
];

export function HealthCardManager({
  petId,
  petName,
  initialRecords,
}: {
  petId: string;
  petName: string;
  initialRecords: HealthRecordItem[];
}) {
  const router = useRouter();
  const [records, setRecords] = useState<HealthRecordItem[]>(initialRecords);
  const [filter, setFilter] = useState<
    "all" | "vaccine" | "weight" | "allergy" | "note"
  >("all");

  // Formulário novo registro
  const [recordType, setRecordType] = useState<
    "vaccine" | "weight" | "allergy" | "note"
  >("vaccine");
  const [title, setTitle] = useState("");
  const [recordDate, setRecordDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nextDueDate, setNextDueDate] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [details, setDetails] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered =
    filter === "all"
      ? records
      : records.filter((r) => r.record_type === filter);

  const vaccinesCount = records.filter((r) => r.record_type === "vaccine").length;
  const allergiesCount = records.filter((r) => r.record_type === "allergy").length;
  const latestWeight = records.find(
    (r) => r.record_type === "weight" && r.value_numeric != null
  );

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
            recordType === "vaccine" && nextDueDate ? nextDueDate : null,
        })
        .select(
          "id, record_type, title, details, value_numeric, record_date, next_due_date"
        )
        .single();

      if (insertErr || !inserted) {
        setError("Erro ao salvar registro: " + (insertErr?.message ?? ""));
        setSaving(false);
        return;
      }

      setRecords((prev) => [inserted as HealthRecordItem, ...prev]);
      setTitle("");
      setDetails("");
      setNextDueDate("");
      setWeightKg("");
      setSuccess("Registro adicionado na carteirinha!");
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
      {/* Resumo rápido */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#22A861]/15 text-[#22A861]">
            <Syringe className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Vacinas</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {vaccinesCount}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#5B1A7E]">
            <Scale className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Último peso</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {latestWeight?.value_numeric
                ? `${Number(latestWeight.value_numeric).toFixed(1)} kg`
                : "—"}
            </p>
          </div>
        </div>

        <div className="card-axpet flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E5484D]/15 text-[#E5484D]">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#6E6A78]">Alergias</p>
            <p className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              {allergiesCount}
            </p>
          </div>
        </div>
      </div>

      {/* Formulário para adicionar novo item */}
      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Plus className="h-5 w-5 text-[#FF7A00]" />
          Adicionar registro na carteirinha de {petName}
        </h2>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleAdd} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                Tipo *
              </label>
              <select
                value={recordType}
                onChange={(e) =>
                  setRecordType(
                    e.target.value as "vaccine" | "weight" | "allergy" | "note"
                  )
                }
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              >
                <option value="vaccine">Vacina</option>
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

            {recordType === "vaccine" && (
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Próxima dose (opcional)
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
              Detalhes / lote / clínica (opcional)
            </label>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Informações adicionais úteis para você ou para o veterinário..."
              className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>

          <Button type="submit" loading={saving}>
            <Plus className="h-4 w-4" />
            Salvar na carteirinha
          </Button>
        </form>
      </section>

      {/* Filtros e histórico */}
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer",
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
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                      {item.title}
                    </h3>
                    {item.details && (
                      <p className="text-sm text-[#6E6A78]">{item.details}</p>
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

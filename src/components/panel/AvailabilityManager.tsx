"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CalendarOff,
  CheckCircle2,
  Clock,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DAY_NAMES } from "@/lib/days";
import { Button } from "@/components/ui/Button";

export interface AvailabilityRow {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface BlockItem {
  id: string;
  starts_at: string;
  ends_at: string;
  reason: string | null;
}

interface DayScheduleState {
  day_of_week: number;
  is_active: boolean;
  start_time: string;
  end_time: string;
  afternoon_start: string;
  afternoon_end: string;
}

function detectLunchBreak(rows: AvailabilityRow[]): boolean {
  const counts = new Map<number, number>();
  for (const r of rows) {
    if (!r.is_active) continue;
    counts.set(r.day_of_week, (counts.get(r.day_of_week) ?? 0) + 1);
  }
  return Array.from(counts.values()).some((c) => c >= 2);
}

export function AvailabilityManager({
  providerId,
  initialSchedule,
  initialBlocks,
}: {
  providerId: string;
  initialSchedule: AvailabilityRow[];
  initialBlocks: BlockItem[];
}) {
  const router = useRouter();
  const [hasLunchBreak, setHasLunchBreak] = useState<boolean>(() =>
    detectLunchBreak(initialSchedule)
  );
  const [schedule, setSchedule] = useState<DayScheduleState[]>(() => {
    const initialHasLunch = detectLunchBreak(initialSchedule);
    return DAY_NAMES.map((_, dow) => {
      const dayRows = initialSchedule
        .filter((r) => r.day_of_week === dow)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));

      if (dayRows.length >= 2) {
        return {
          day_of_week: dow,
          is_active: dayRows[0].is_active,
          start_time: dayRows[0].start_time.slice(0, 5),
          end_time: dayRows[0].end_time.slice(0, 5),
          afternoon_start: dayRows[1].start_time.slice(0, 5),
          afternoon_end: dayRows[1].end_time.slice(0, 5),
        };
      }
      if (dayRows.length === 1) {
        const single = dayRows[0];
        const sStart = single.start_time.slice(0, 5);
        const sEnd = single.end_time.slice(0, 5);
        return {
          day_of_week: dow,
          is_active: single.is_active,
          start_time: sStart,
          end_time: sEnd,
          afternoon_start: "13:30",
          afternoon_end: sEnd > "13:30" ? sEnd : "18:00",
        };
      }
      return {
        day_of_week: dow,
        is_active: false,
        start_time: "09:00",
        end_time: initialHasLunch ? "12:00" : "18:00",
        afternoon_start: "13:30",
        afternoon_end: "18:00",
      };
    });
  });

  const [blocks, setBlocks] = useState<BlockItem[]>(initialBlocks);
  const [blockDate, setBlockDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [blockStart, setBlockStart] = useState("09:00");
  const [blockEnd, setBlockEnd] = useState("18:00");
  const [blockReason, setBlockReason] = useState("");

  const [savingSchedule, setSavingSchedule] = useState(false);
  const [savingBlock, setSavingBlock] = useState(false);
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function updateDay(
    dow: number,
    patch: Partial<
      Pick<
        DayScheduleState,
        | "is_active"
        | "start_time"
        | "end_time"
        | "afternoon_start"
        | "afternoon_end"
      >
    >
  ) {
    setSchedule((prev) =>
      prev.map((row) => (row.day_of_week === dow ? { ...row, ...patch } : row))
    );
  }

  function handleToggleLunchBreak(checked: boolean) {
    setHasLunchBreak(checked);
    setError(null);
    setSchedule((prev) =>
      prev.map((row) => {
        if (checked) {
          // Ao ativar pausa para almoço, ajusta automaticamente dias em turno corrido (ex.: 09:00-18:00 -> 09:00-12:00 e 13:30-18:00)
          if (row.end_time >= row.afternoon_start) {
            return {
              ...row,
              end_time: row.start_time < "12:00" ? "12:00" : row.end_time,
              afternoon_start: "13:30",
              afternoon_end: row.end_time > "13:30" ? row.end_time : "18:00",
            };
          }
          return row;
        }
        // Ao desativar pausa para almoço, une os dois turnos no expediente corrido
        return {
          ...row,
          end_time:
            row.afternoon_end > row.end_time ? row.afternoon_end : row.end_time,
        };
      })
    );
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    for (const row of schedule) {
      if (!row.is_active) continue;
      if (row.end_time <= row.start_time) {
        setError(
          `Em ${DAY_NAMES[row.day_of_week]}, o horário final ${
            hasLunchBreak ? "do 1º turno " : ""
          }deve ser maior que o inicial.`
        );
        return;
      }
      if (hasLunchBreak) {
        if (row.afternoon_start < row.end_time) {
          setError(
            `Em ${DAY_NAMES[row.day_of_week]}, o retorno do almoço (${row.afternoon_start}) não pode ser anterior ao fim da manhã (${row.end_time}).`
          );
          return;
        }
        if (row.afternoon_end <= row.afternoon_start) {
          setError(
            `Em ${DAY_NAMES[row.day_of_week]}, o horário final do 2º turno deve ser maior que o início do 2º turno.`
          );
          return;
        }
      }
    }

    setSavingSchedule(true);
    try {
      const supabase = createClient();
      // Remove grade geral anterior (staff_id IS NULL) e grava a nova
      const { error: delErr } = await supabase
        .from("provider_availability")
        .delete()
        .eq("provider_id", providerId)
        .is("staff_id", null);

      if (delErr) {
        setError("Erro ao atualizar horários: " + delErr.message);
        setSavingSchedule(false);
        return;
      }

      const activeRows: {
        provider_id: string;
        staff_id: null;
        day_of_week: number;
        start_time: string;
        end_time: string;
        is_active: boolean;
      }[] = [];

      for (const r of schedule) {
        if (!r.is_active) continue;
        activeRows.push({
          provider_id: providerId,
          staff_id: null,
          day_of_week: r.day_of_week,
          start_time: r.start_time,
          end_time: r.end_time,
          is_active: true,
        });
        if (hasLunchBreak) {
          activeRows.push({
            provider_id: providerId,
            staff_id: null,
            day_of_week: r.day_of_week,
            start_time: r.afternoon_start,
            end_time: r.afternoon_end,
            is_active: true,
          });
        }
      }

      if (activeRows.length > 0) {
        const { error: insErr } = await supabase
          .from("provider_availability")
          .insert(activeRows);
        if (insErr) {
          setError("Erro ao salvar horários: " + insErr.message);
          setSavingSchedule(false);
          return;
        }
      }

      setSuccess("Horários semanais salvos com sucesso!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao salvar horários.");
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!blockDate || blockEnd <= blockStart) {
      setError("Informe uma data e um intervalo de horário válido para o bloqueio.");
      return;
    }

    const startsAt = new Date(`${blockDate}T${blockStart}:00`).toISOString();
    const endsAt = new Date(`${blockDate}T${blockEnd}:00`).toISOString();

    setSavingBlock(true);
    try {
      const supabase = createClient();
      const { data: created, error: insErr } = await supabase
        .from("provider_blocks")
        .insert({
          provider_id: providerId,
          starts_at: startsAt,
          ends_at: endsAt,
          reason: blockReason.trim() || "Folga / Bloqueio",
        })
        .select("id, starts_at, ends_at, reason")
        .single();

      if (insErr || !created) {
        setError("Erro ao criar bloqueio: " + (insErr?.message ?? ""));
        setSavingBlock(false);
        return;
      }

      setBlocks((prev) => [created as BlockItem, ...prev]);
      setBlockReason("");
      setSuccess("Bloqueio adicionado na agenda!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao criar bloqueio.");
    } finally {
      setSavingBlock(false);
    }
  }

  async function handleDeleteBlock(id: string) {
    setDeletingBlockId(id);
    try {
      const supabase = createClient();
      await supabase
        .from("provider_blocks")
        .delete()
        .eq("id", id)
        .eq("provider_id", providerId);
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      router.refresh();
    } finally {
      setDeletingBlockId(null);
    }
  }

  return (
    <div className="space-y-6">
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

      {/* Grade semanal */}
      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Clock className="h-5 w-5 text-[#FF7A00]" />
          Horários de atendimento semanal
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Os tutores só verão horários livres dentro dos dias e turnos ativados
          abaixo.
        </p>

        <form onSubmit={handleSaveSchedule} className="mt-5 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#FF7A00]/30 bg-[#FFF7EE] p-3.5 text-sm">
            <input
              type="checkbox"
              checked={hasLunchBreak}
              onChange={(e) => handleToggleLunchBreak(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF7A00]"
            />
            <div>
              <p className="font-bold text-[#5B1A7E]">
                Fecha para o almoço? (2 turnos por dia)
              </p>
              <p className="text-xs text-[#6E6A78]">
                Marque esta opção para configurar horário de manhã e tarde
                separadamente. Sem marcar, vale um único expediente corrido.
              </p>
            </div>
          </label>

          {schedule.map((row) => (
            <div
              key={row.day_of_week}
              className="flex flex-col gap-3 rounded-2xl border border-[#5B1A7E]/10 bg-[#FBF8FD] p-3.5 lg:flex-row lg:items-center lg:justify-between"
            >
              <label className="flex cursor-pointer items-center gap-3 text-sm font-bold text-[#3D0F57]">
                <input
                  type="checkbox"
                  checked={row.is_active}
                  onChange={(e) =>
                    updateDay(row.day_of_week, { is_active: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#FF7A00]"
                />
                <span className="w-32">{DAY_NAMES[row.day_of_week]}</span>
              </label>

              {row.is_active ? (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    {hasLunchBreak && (
                      <span className="text-[11px] font-bold text-[#5B1A7E]">
                        1º turno
                      </span>
                    )}
                    <input
                      type="time"
                      value={row.start_time}
                      onChange={(e) =>
                        updateDay(row.day_of_week, {
                          start_time: e.target.value,
                        })
                      }
                      aria-label={`Início ${DAY_NAMES[row.day_of_week]}`}
                      className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm font-semibold"
                    />
                    <span className="text-xs font-bold text-[#6E6A78]">até</span>
                    <input
                      type="time"
                      value={row.end_time}
                      onChange={(e) =>
                        updateDay(row.day_of_week, { end_time: e.target.value })
                      }
                      aria-label={`Fim ${DAY_NAMES[row.day_of_week]}`}
                      className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm font-semibold"
                    />
                  </div>

                  {hasLunchBreak && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#5B1A7E]">
                        2º turno
                      </span>
                      <input
                        type="time"
                        value={row.afternoon_start}
                        onChange={(e) =>
                          updateDay(row.day_of_week, {
                            afternoon_start: e.target.value,
                          })
                        }
                        aria-label={`Início tarde ${DAY_NAMES[row.day_of_week]}`}
                        className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm font-semibold"
                      />
                      <span className="text-xs font-bold text-[#6E6A78]">
                        até
                      </span>
                      <input
                        type="time"
                        value={row.afternoon_end}
                        onChange={(e) =>
                          updateDay(row.day_of_week, {
                            afternoon_end: e.target.value,
                          })
                        }
                        aria-label={`Fim tarde ${DAY_NAMES[row.day_of_week]}`}
                        className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm font-semibold"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-xs font-bold text-[#6E6A78]">
                  Folga / Fechado
                </span>
              )}
            </div>
          ))}

          <div className="pt-2">
            <Button type="submit" loading={savingSchedule}>
              <Save className="h-4 w-4" />
              Salvar grade semanal
            </Button>
          </div>
        </form>
      </section>

      {/* Bloqueios e folgas pontuais */}
      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <CalendarOff className="h-5 w-5 text-[#FF7A00]" />
          Folgas e bloqueios pontuais
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Bloqueie feriados, férias ou horários específicos em que você não
          poderá atender.
        </p>

        <form onSubmit={handleAddBlock} className="mt-4 grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Data
            </label>
            <input
              type="date"
              value={blockDate}
              onChange={(e) => setBlockDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Início
            </label>
            <input
              type="time"
              value={blockStart}
              onChange={(e) => setBlockStart(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Fim
            </label>
            <input
              type="time"
              value={blockEnd}
              onChange={(e) => setBlockEnd(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Motivo (opcional)
            </label>
            <input
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Ex.: Feriado"
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-4">
            <Button type="submit" size="sm" loading={savingBlock}>
              <Plus className="h-4 w-4" />
              Adicionar bloqueio
            </Button>
          </div>
        </form>

        {blocks.length > 0 && (
          <div className="mt-5 space-y-2">
            {blocks.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5B1A7E]/10 bg-[#FBF8FD] px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-[#5B1A7E]">
                    {b.reason || "Bloqueio"}
                  </p>
                  <p className="text-xs text-[#6E6A78]">
                    {new Date(b.starts_at).toLocaleString("pt-BR")} até{" "}
                    {new Date(b.ends_at).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  loading={deletingBlockId === b.id}
                  onClick={() => handleDeleteBlock(b.id)}
                  className="text-[#E5484D] hover:bg-[#E5484D]/10"
                >
                  <Trash2 className="h-4 w-4" />
                  Remover
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(total: number): string {
  const h = String(Math.floor(total / 60)).padStart(2, "0");
  const m = String(total % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const providerId = searchParams.get("providerId");
    const serviceId = searchParams.get("serviceId");
    const date = searchParams.get("date"); // YYYY-MM-DD
    const staffId = searchParams.get("staffId"); // uuid | "any" | null

    if (!providerId || !serviceId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Parâmetros inválidos para consulta de horários." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Horário local de Brasília (-03:00) para o dia selecionado
    const dayStartIso = `${date}T00:00:00-03:00`;
    const dayEndIso = `${date}T23:59:59-03:00`;
    const dow = new Date(`${date}T12:00:00-03:00`).getDay();

    const [serviceRes, availRes, blocksRes, staffRes, apptsRes] =
      await Promise.all([
        supabase
          .from("services")
          .select("id, duration_minutes, is_active")
          .eq("id", serviceId)
          .eq("provider_id", providerId)
          .maybeSingle(),
        supabase
          .from("provider_availability")
          .select("start_time, end_time")
          .eq("provider_id", providerId)
          .eq("day_of_week", dow)
          .eq("is_active", true)
          .is("staff_id", null)
          .order("start_time", { ascending: true }),
        supabase
          .from("provider_blocks")
          .select("starts_at, ends_at, staff_id")
          .eq("provider_id", providerId)
          .lt("starts_at", dayEndIso)
          .gt("ends_at", dayStartIso),
        supabase
          .from("provider_staff")
          .select("id")
          .eq("provider_id", providerId)
          .eq("is_active", true),
        supabase
          .from("appointments")
          .select("starts_at, ends_at, slot_owner_id")
          .eq("provider_id", providerId)
          .in("status", ["pending_confirmation", "confirmed"])
          .lt("starts_at", dayEndIso)
          .gt("ends_at", dayStartIso),
      ]);

    if (!serviceRes.data || !serviceRes.data.is_active) {
      return NextResponse.json({ slots: [], message: "Serviço indisponível." });
    }

    const duration = serviceRes.data.duration_minutes || 60;
    const availWindows = availRes.data ?? [];
    if (availWindows.length === 0) {
      return NextResponse.json({
        slots: [],
        message: "Não há expediente configurado para este dia da semana.",
      });
    }

    const activeStaffIds = (staffRes.data ?? []).map((s) => s.id);
    // Quem pode assumir o slot:
    // - se escolheu funcionário específico: apenas [staffId]
    // - se escolheu "any" (ou omitiu) e a empresa tem funcionários: qualquer um dos activeStaffIds
    // - senão (profissional autônomo / empresa sem equipe): [providerId]
    const candidateOwners: string[] =
      staffId && staffId !== "any"
        ? [staffId]
        : activeStaffIds.length > 0
        ? activeStaffIds
        : [providerId];

    const blocks = (blocksRes.data ?? []).map((b) => ({
      startMs: new Date(b.starts_at).getTime(),
      endMs: new Date(b.ends_at).getTime(),
      staffId: b.staff_id as string | null,
    }));

    const appts = (apptsRes.data ?? []).map((a) => ({
      startMs: new Date(a.starts_at).getTime(),
      endMs: new Date(a.ends_at).getTime(),
      ownerId: a.slot_owner_id as string,
    }));

    const nowMs = Date.now() + 15 * 60 * 1000; // margem mínima de 15 min
    const slots: { time: string; startsAt: string; endsAt: string }[] = [];

    for (const win of availWindows) {
      const startMin = timeToMinutes(String(win.start_time));
      const endMin = timeToMinutes(String(win.end_time));

      for (let m = startMin; m + duration <= endMin; m += 30) {
        const timeStr = minutesToTime(m);
        const endStr = minutesToTime(m + duration);
        const slotStartIso = `${date}T${timeStr}:00-03:00`;
        const slotEndIso = `${date}T${endStr}:00-03:00`;
        const slotStartMs = new Date(slotStartIso).getTime();
        const slotEndMs = new Date(slotEndIso).getTime();

        if (slotStartMs < nowMs) continue;

        // Verifica se algum candidateOwner está 100% livre nesse intervalo
        const hasFreeOwner = candidateOwners.some((ownerId) => {
          const blocked = blocks.some(
            (b) =>
              (b.staffId === null || b.staffId === ownerId) &&
              overlaps(slotStartMs, slotEndMs, b.startMs, b.endMs)
          );
          if (blocked) return false;

          const busy = appts.some(
            (a) =>
              a.ownerId === ownerId &&
              overlaps(slotStartMs, slotEndMs, a.startMs, a.endMs)
          );
          return !busy;
        });

        if (hasFreeOwner) {
          slots.push({
            time: timeStr,
            startsAt: new Date(slotStartIso).toISOString(),
            endsAt: new Date(slotEndIso).toISOString(),
          });
        }
      }
    }

    return NextResponse.json({ slots });
  } catch {
    return NextResponse.json(
      { error: "Erro ao consultar horários disponíveis." },
      { status: 500 }
    );
  }
}

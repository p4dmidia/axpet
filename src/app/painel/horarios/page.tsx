import { requireProviderContext } from "@/lib/provider-auth";
import { createClient } from "@/lib/supabase/server";
import {
  AvailabilityManager,
  type AvailabilityRow,
  type BlockItem,
} from "@/components/panel/AvailabilityManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Horários e Bloqueios — Painel AXPET",
};

export default async function PainelHorariosPage() {
  const { provider } = await requireProviderContext();
  const supabase = await createClient();

  const [{ data: schedule }, { data: blocks }] = await Promise.all([
    supabase
      .from("provider_availability")
      .select("day_of_week, start_time, end_time, is_active")
      .eq("provider_id", provider.id)
      .is("staff_id", null)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("provider_blocks")
      .select("id, starts_at, ends_at, reason")
      .eq("provider_id", provider.id)
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true }),
  ]);

  return (
    <AvailabilityManager
      providerId={provider.id}
      initialSchedule={(schedule as AvailabilityRow[] | null) ?? []}
      initialBlocks={(blocks as BlockItem[] | null) ?? []}
    />
  );
}

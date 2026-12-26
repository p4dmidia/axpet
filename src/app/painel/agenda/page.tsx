import { requireProviderContext } from "@/lib/provider-auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { formatPetSizeLabel } from "@/lib/pet-sizes";
import {
  ProviderAgendaManager,
  type ProviderAppointmentItem,
} from "@/components/panel/ProviderAgendaManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Agenda — Painel AXPET",
};

export default async function PainelAgendaPage() {
  const { user, provider } = await requireProviderContext();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const { data: appts } = await adminClient
    .from("appointments")
    .select(
      "id, starts_at, ends_at, status, price_total, provider_amount, commission_percent, notes, share_health_card, pet_id, profiles!appointments_tutor_id_fkey(full_name, phone), pets(name, breed, size, birth_date, health_notes), services(name), provider_staff(name)"
    )
    .eq("provider_id", provider.id)
    .order("starts_at", { ascending: false });

  // Carrega carteirinhas apenas dos agendamentos onde o tutor compartilhou (respeitando RLS)
  const sharedPetIds = Array.from(
    new Set(
      (appts ?? [])
        .filter((a) => a.share_health_card)
        .map((a) => a.pet_id as string)
    )
  );

  const healthByPet = new Map<
    string,
    {
      id: string;
      title: string;
      record_type: string;
      details: string | null;
      record_date: string;
      attachment_url: string | null;
      provider_name: string | null;
    }[]
  >();

  if (sharedPetIds.length > 0) {
    const { data: healthRows } = await supabase
      .from("pet_health_records")
      .select(
        "id, pet_id, title, record_type, details, record_date, attachment_url, providers(business_name)"
      )
      .in("pet_id", sharedPetIds)
      .order("record_date", { ascending: false });

    for (const r of healthRows ?? []) {
      const prov = r.providers as unknown as { business_name: string } | null;
      const list = healthByPet.get(r.pet_id) ?? [];
      list.push({
        id: r.id,
        title: r.title,
        record_type: r.record_type,
        details: r.details,
        record_date: r.record_date,
        attachment_url: r.attachment_url,
        provider_name: prov?.business_name ?? null,
      });
      healthByPet.set(r.pet_id, list);
    }
  }

  const items: ProviderAppointmentItem[] = (appts ?? []).map((row) => {
    const tutor = row.profiles as unknown as {
      full_name: string;
      phone: string | null;
    } | null;
    const pet = row.pets as unknown as {
      name: string;
      breed: string | null;
      size?: string | null;
      birth_date: string | null;
      health_notes: string | null;
    } | null;
    const srv = row.services as unknown as { name: string } | null;
    const staff = row.provider_staff as unknown as { name: string } | null;
    const petSizeText = pet?.size ? formatPetSizeLabel(pet.size) : null;
    const breedWithSize = [pet?.breed, petSizeText].filter(Boolean).join(" • ") || null;

    return {
      id: row.id,
      starts_at: row.starts_at,
      ends_at: row.ends_at,
      status: row.status,
      price_total: Number(row.price_total || 0),
      provider_amount: Number(row.provider_amount || 0),
      commission_percent: Number(row.commission_percent || 0),
      notes: row.notes,
      share_health_card: Boolean(row.share_health_card),
      tutor_name: tutor?.full_name || "Tutor",
      tutor_phone: tutor?.phone ?? null,
      pet_id: row.pet_id,
      pet_name: pet?.name ?? "Pet",
      pet_breed: breedWithSize,
      pet_birth_date: pet?.birth_date ?? null,
      pet_health_notes: pet?.health_notes ?? null,
      service_name: srv?.name ?? "Serviço",
      staff_name: staff?.name ?? null,
      health_records: row.share_health_card
        ? healthByPet.get(row.pet_id) ?? []
        : [],
    };
  });

  return (
    <ProviderAgendaManager
      userId={user.userId}
      providerId={provider.id}
      providerName={provider.business_name}
      initialItems={items}
    />
  );
}

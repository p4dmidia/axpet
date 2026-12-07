import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  TutorAppointmentsList,
  type TutorAppointmentItem,
} from "@/components/booking/TutorAppointmentsList";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Minha Agenda — AXPET",
};

export default async function AgendaTutorPage() {
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect("/entrar?next=/agenda");
  }

  const supabase = await createClient();

  const [apptsRes, settingsRes] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, ends_at, status, price_total, notes, cancellation_reason, providers(business_name, slug), services(name), pets(name), provider_staff(name)"
      )
      .eq("tutor_id", currentUser.userId)
      .order("starts_at", { ascending: false }),
    supabase
      .from("platform_settings")
      .select("free_cancellation_hours, late_cancellation_refund_percent")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  const items: TutorAppointmentItem[] = (apptsRes.data ?? []).map((row) => {
    const prov = row.providers as unknown as {
      business_name: string;
      slug: string;
    } | null;
    const srv = row.services as unknown as { name: string } | null;
    const pet = row.pets as unknown as { name: string } | null;
    const staff = row.provider_staff as unknown as { name: string } | null;

    return {
      id: row.id,
      starts_at: row.starts_at,
      ends_at: row.ends_at,
      status: row.status,
      price_total: Number(row.price_total || 0),
      notes: row.notes,
      cancellation_reason: row.cancellation_reason,
      provider_name: prov?.business_name ?? "Profissional",
      provider_slug: prov?.slug ?? "",
      service_name: srv?.name ?? "Serviço",
      pet_name: pet?.name ?? "Pet",
      staff_name: staff?.name ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Minha Agenda
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Acompanhe seus agendamentos confirmados, pendentes e histórico.
        </p>
      </div>

      <TutorAppointmentsList
        initialItems={items}
        freeCancellationHours={Number(
          settingsRes.data?.free_cancellation_hours ?? 24
        )}
        lateRefundPercent={Number(
          settingsRes.data?.late_cancellation_refund_percent ?? 50
        )}
      />
    </div>
  );
}

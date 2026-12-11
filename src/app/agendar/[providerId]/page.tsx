import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getUserGuardianPetIds } from "@/lib/pet-guardians";
import {
  BookingFlow,
  type BookingPet,
  type BookingService,
  type BookingStaff,
} from "@/components/booking/BookingFlow";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Agendar Serviço — AXPET",
};

export default async function AgendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ providerId: string }>;
  searchParams: Promise<{ servico?: string }>;
}) {
  const { providerId } = await params;
  const { servico } = await searchParams;

  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect(`/entrar?next=/agendar/${providerId}`);
  }

  const supabase = await createClient();

  const [providerRes, servicesRes, guardianPets, staffRes, settingsRes] =
    await Promise.all([
      supabase
        .from("providers")
        .select("id, business_name, slug, approval_status")
        .eq("id", providerId)
        .eq("approval_status", "approved")
        .maybeSingle(),
      supabase
        .from("services")
        .select("id, name, price, duration_minutes, serves_at_home")
        .eq("provider_id", providerId)
        .eq("is_active", true)
        .order("price", { ascending: true }),
      getUserGuardianPetIds(currentUser.userId),
      supabase
        .from("provider_staff")
        .select("id, name, role_title")
        .eq("provider_id", providerId)
        .eq("is_active", true),
      supabase
        .from("platform_settings")
        .select("free_cancellation_hours, late_cancellation_refund_percent")
        .eq("id", 1)
        .maybeSingle(),
    ]);

  const petsRes =
    guardianPets.allIds.length > 0
      ? await supabase
          .from("pets")
          .select("id, name, species, breed")
          .in("id", guardianPets.allIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  if (!providerRes.data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <div>
        <Link
          href={`/profissional/${providerRes.data.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para {providerRes.data.business_name}
        </Link>
        <h1 className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
          Agendar em {providerRes.data.business_name}
        </h1>
      </div>

      <BookingFlow
        providerId={providerRes.data.id}
        providerName={providerRes.data.business_name}
        providerSlug={providerRes.data.slug}
        services={(servicesRes.data as BookingService[] | null) ?? []}
        pets={(petsRes.data as BookingPet[] | null) ?? []}
        staff={(staffRes.data as BookingStaff[] | null) ?? []}
        initialServiceId={servico}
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

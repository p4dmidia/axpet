import { cookies } from "next/headers";
import { getRuntimeEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { PartnersLandingClient } from "@/components/partners/PartnersLandingClient";
import type {
  PartnerMaterialRow,
  PartnerPlanRow,
  PartnerRow,
} from "@/lib/partners";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Seja um Parceiro — Exército AXPet",
  description:
    "Torne-se Embaixador, Afiliado ou Licenciado AXPet e ganhe comissões divulgando o maior ecossistema pet.",
};

export default async function ParceirosPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const cookieStore = await cookies();
  const initialSponsorCode = (
    sp.ref ||
    cookieStore.get("axpet_ref")?.value ||
    ""
  )
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");

  const [{ data: plansData }, { data: settings }] = await Promise.all([
    supabase
      .from("partner_plans")
      .select(
        "id, partner_type, name, description, join_fee, monthly_fee, benefits, is_active, sort_order"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("platform_settings")
      .select(
        "partner_licenciado_direct_percent, partner_seller_percent, partner_network_l1_percent, partner_network_l2_percent, partner_network_l3_percent, partner_cookie_days, partner_commission_release_days"
      )
      .eq("id", 1)
      .maybeSingle(),
  ]);

  let existingPartner: PartnerRow | null = null;
  let pendingPaymentId: string | null = null;
  let materials: PartnerMaterialRow[] = [];

  if (user) {
    const { data: partnerData } = await supabase
      .from("partners")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (partnerData) {
      existingPartner = partnerData as PartnerRow;

      if (existingPartner.status === "pending_payment") {
        const { data: pay } = await supabase
          .from("payments")
          .select("id")
          .eq("reference_type", "partner_plan")
          .eq("reference_id", existingPartner.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        pendingPaymentId = pay?.id ?? null;
      }

      if (existingPartner.status === "active") {
        const { data: mats } = await supabase
          .from("partner_materials")
          .select("id, partner_type, title, description, url, is_active, created_at")
          .eq("is_active", true)
          .order("created_at", { ascending: false });
        materials = (mats ?? []) as PartnerMaterialRow[];
      }
    }
  }

  const plans: PartnerPlanRow[] = (plansData ?? []).map((p) => ({
    ...p,
    join_fee: Number(p.join_fee || 0),
    monthly_fee: Number(p.monthly_fee || 0),
  })) as PartnerPlanRow[];

  const appBaseUrl =
    getRuntimeEnv("NEXT_PUBLIC_APP_URL") || "https://axpet.com.br";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <PartnersLandingClient
        isLoggedIn={Boolean(user)}
        plans={plans}
        existingPartner={existingPartner}
        pendingPaymentId={pendingPaymentId}
        materials={materials}
        initialSponsorCode={initialSponsorCode}
        commissionPreview={{
          licenciadoDirectPercent: Number(
            settings?.partner_licenciado_direct_percent ?? 3
          ),
          sellerPercent: Number(settings?.partner_seller_percent ?? 2),
          networkL1Percent: Number(settings?.partner_network_l1_percent ?? 1),
          networkL2Percent: Number(settings?.partner_network_l2_percent ?? 0),
          networkL3Percent: Number(settings?.partner_network_l3_percent ?? 0),
          cookieDays: Number(settings?.partner_cookie_days ?? 30),
          releaseDays: Number(settings?.partner_commission_release_days ?? 7),
        }}
        appBaseUrl={appBaseUrl}
      />
    </div>
  );
}

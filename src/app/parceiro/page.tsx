import { redirect } from "next/navigation";
import { getRuntimeEnv } from "@/lib/env";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  PartnerDashboardClient,
  type NetworkNodeSummary,
  type PartnerCommissionItem,
} from "@/components/partners/PartnerDashboardClient";
import type {
  PartnerMaterialRow,
  PartnerRow,
  PartnerStatus,
  PartnerType,
} from "@/lib/partners";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Painel do Parceiro — Exército AXPet",
};

export default async function ParceiroDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar?next=/parceiro");
  }

  const { data: partnerData } = await supabase
    .from("partners")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!partnerData) {
    redirect("/parceiros");
  }

  const partner = partnerData as PartnerRow;
  const admin = createAdminClient();

  const [{ data: commRows }, { data: matsData }, { data: l1Rows }] =
    await Promise.all([
      admin
        .from("partner_commissions")
        .select(
          "id, level, percent, amount, status, release_at, paid_at, payout_receipt_url, payout_notes, created_at, sale_splits(gross_amount)"
        )
        .eq("partner_id", partner.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("partner_materials")
        .select("id, partner_type, title, description, url, is_active, created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
      admin
        .from("partners")
        .select(
          "id, partner_type, status, coupon_code, created_at, profiles(full_name)"
        )
        .eq("sponsor_partner_id", partner.id)
        .order("created_at", { ascending: false }),
    ]);

  const mapNode = (r: Record<string, unknown>): NetworkNodeSummary => {
    const prof = r.profiles as { full_name?: string | null } | null;
    return {
      id: r.id as string,
      name: prof?.full_name || "Parceiro AXPet",
      partner_type: r.partner_type as PartnerType,
      status: r.status as PartnerStatus,
      coupon_code: r.coupon_code as string,
      created_at: r.created_at as string,
    };
  };

  const networkL1: NetworkNodeSummary[] = (l1Rows ?? []).map((r) =>
    mapNode(r as unknown as Record<string, unknown>)
  );

  let networkL2: NetworkNodeSummary[] = [];
  let networkL3: NetworkNodeSummary[] = [];

  if (networkL1.length > 0) {
    const { data: l2Rows } = await admin
      .from("partners")
      .select(
        "id, partner_type, status, coupon_code, created_at, profiles(full_name)"
      )
      .in(
        "sponsor_partner_id",
        networkL1.map((n) => n.id)
      )
      .order("created_at", { ascending: false });

    networkL2 = (l2Rows ?? []).map((r) =>
      mapNode(r as unknown as Record<string, unknown>)
    );

    if (networkL2.length > 0) {
      const { data: l3Rows } = await admin
        .from("partners")
        .select(
          "id, partner_type, status, coupon_code, created_at, profiles(full_name)"
        )
        .in(
          "sponsor_partner_id",
          networkL2.map((n) => n.id)
        )
        .order("created_at", { ascending: false });

      networkL3 = (l3Rows ?? []).map((r) =>
        mapNode(r as unknown as Record<string, unknown>)
      );
    }
  }

  const commissions: PartnerCommissionItem[] = (commRows ?? []).map((c) => {
    const split = c.sale_splits as unknown as {
      gross_amount?: number | null;
    } | null;
    return {
      id: c.id as string,
      level: Number(c.level) as 0 | 1 | 2 | 3,
      percent: Number(c.percent || 0),
      amount: Number(c.amount || 0),
      status: c.status as "pending" | "available" | "paid" | "reversed",
      release_at: c.release_at as string,
      paid_at: (c.paid_at as string | null) ?? null,
      payout_receipt_url: (c.payout_receipt_url as string | null) ?? null,
      payout_notes: (c.payout_notes as string | null) ?? null,
      created_at: c.created_at as string,
      sale_gross_amount: Number(split?.gross_amount || 0),
    };
  });

  const appBaseUrl =
    getRuntimeEnv("NEXT_PUBLIC_APP_URL") || "https://axpet.com.br";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PartnerDashboardClient
        partner={partner}
        commissions={commissions}
        materials={(matsData ?? []) as PartnerMaterialRow[]}
        networkL1={networkL1}
        networkL2={networkL2}
        networkL3={networkL3}
        appBaseUrl={appBaseUrl}
      />
    </div>
  );
}

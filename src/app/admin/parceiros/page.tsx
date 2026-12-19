import { requireAdminContext } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  AdminPartnersClient,
  type AdminCommissionItem,
  type AdminPartnerItem,
} from "@/components/admin/AdminPartnersClient";
import type {
  PartnerMaterialRow,
  PartnerPlanRow,
  PartnerStatus,
  PartnerType,
} from "@/lib/partners";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Parceiros (Exército AXPet) — Admin AXPET",
};

export default async function AdminParceirosPage() {
  await requireAdminContext();
  const supabase = createAdminClient();

  const [
    { data: partnersData },
    { data: plansData },
    { data: materialsData },
    { data: commissionsData },
  ] = await Promise.all([
    supabase
      .from("partners")
      .select(
        "id, user_id, partner_type, plan_id, status, referral_code, coupon_code, sponsor_partner_id, document_number, phone, pix_key, city, state, bio, rejection_reason, created_at, profiles(full_name, email)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("partner_plans")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("partner_materials")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("partner_commissions")
      .select(
        "id, partner_id, level, percent, amount, status, release_at, paid_at, payout_receipt_url, payout_notes, created_at, sale_splits(gross_amount)"
      )
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const plans: PartnerPlanRow[] = (plansData ?? []).map((p) => ({
    ...p,
    join_fee: Number(p.join_fee || 0),
    monthly_fee: Number(p.monthly_fee || 0),
  })) as PartnerPlanRow[];

  const planNameById = new Map(plans.map((p) => [p.id, p.name]));
  const codeByPartnerId = new Map(
    (partnersData ?? []).map((p) => [p.id as string, p.referral_code as string])
  );

  const partners: AdminPartnerItem[] = (partnersData ?? []).map((row) => {
    const prof = row.profiles as unknown as {
      full_name?: string | null;
      email?: string | null;
    } | null;

    return {
      id: row.id as string,
      user_id: row.user_id as string,
      partner_type: row.partner_type as PartnerType,
      plan_id: (row.plan_id as string | null) ?? null,
      status: row.status as PartnerStatus,
      referral_code: row.referral_code as string,
      coupon_code: row.coupon_code as string,
      sponsor_partner_id: (row.sponsor_partner_id as string | null) ?? null,
      document_number: (row.document_number as string) ?? "",
      phone: (row.phone as string) ?? "",
      pix_key: (row.pix_key as string) ?? "",
      city: (row.city as string) ?? "",
      state: (row.state as string) ?? "",
      bio: (row.bio as string) ?? "",
      rejection_reason: (row.rejection_reason as string | null) ?? null,
      created_at: row.created_at as string,
      profile_name: prof?.full_name || "Usuário",
      profile_email: prof?.email || "",
      plan_name: row.plan_id
        ? planNameById.get(row.plan_id as string) ?? "Plano removido"
        : "—",
      sponsor_code: row.sponsor_partner_id
        ? codeByPartnerId.get(row.sponsor_partner_id as string) ?? null
        : null,
    };
  });

  const partnerMap = new Map(partners.map((p) => [p.id, p]));
  const commissions: AdminCommissionItem[] = (commissionsData ?? []).map(
    (row) => {
      const p = partnerMap.get(row.partner_id as string);
      const split = row.sale_splits as unknown as {
        gross_amount?: number | null;
      } | null;
      return {
        id: row.id as string,
        partner_id: row.partner_id as string,
        partner_user_id: p?.user_id ?? "",
        partner_name: p?.profile_name ?? "Parceiro",
        partner_type: p?.partner_type ?? "afiliado",
        partner_pix_key: p?.pix_key ?? "",
        level: Number(row.level) as 0 | 1 | 2 | 3,
        percent: Number(row.percent || 0),
        amount: Number(row.amount || 0),
        status: row.status as "pending" | "available" | "paid" | "reversed",
        release_at: row.release_at as string,
        paid_at: (row.paid_at as string | null) ?? null,
        payout_receipt_url: (row.payout_receipt_url as string | null) ?? null,
        payout_notes: (row.payout_notes as string | null) ?? null,
        created_at: row.created_at as string,
        sale_gross_amount: Number(split?.gross_amount || 0),
      };
    }
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Programa de Parceiros — Exército AXPet
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Aprove ou recuse cadastros, configure valores dos planos, publique
          materiais e gerencie as comissões a pagar.
        </p>
      </div>

      <AdminPartnersClient
        initialPartners={partners}
        initialPlans={plans}
        initialMaterials={(materialsData ?? []) as PartnerMaterialRow[]}
        initialCommissions={commissions}
      />
    </div>
  );
}

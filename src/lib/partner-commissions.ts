import type { SupabaseClient } from "@supabase/supabase-js";
import { roundMoney } from "@/lib/ecosystem-fees";
import { sanitizePartnerCode, type PartnerStatus, type PartnerType } from "@/lib/partners";

export interface PartnerCommissionConfig {
  ecosystem_fee_percent: number;
  partner_licenciado_direct_percent: number;
  partner_seller_percent: number;
  partner_network_l1_percent: number;
  partner_network_l2_percent: number;
  partner_network_l3_percent: number;
  partner_commission_release_days: number;
  partner_inactive_forfeits_commission: boolean;
}

export const DEFAULT_PARTNER_COMMISSION_CONFIG: PartnerCommissionConfig = {
  ecosystem_fee_percent: 10.0,
  partner_licenciado_direct_percent: 3.0,
  partner_seller_percent: 2.0,
  partner_network_l1_percent: 1.0,
  partner_network_l2_percent: 0.0,
  partner_network_l3_percent: 0.0,
  partner_commission_release_days: 7,
  partner_inactive_forfeits_commission: true,
};

export interface PartnerChainNode {
  id: string;
  user_id: string;
  partner_type: PartnerType;
  status: PartnerStatus;
  referral_code: string;
  coupon_code: string;
  sponsor_partner_id: string | null;
}

export interface CalculatedPartnerCommission {
  partnerId: string;
  partnerCode: string;
  partnerType: PartnerType;
  level: 0 | 1 | 2 | 3;
  percent: number;
  amount: number;
}

export interface PartnerCommissionCalculationResult {
  attributedPartnerId: string | null;
  attributedCode: string | null;
  entries: CalculatedPartnerCommission[];
  totalPartnerCommissions: number;
  forfeitedToAxpet: number;
}

/**
 * Valida se a configuração de percentuais MMN respeita o teto da Taxa do Ecossistema.
 */
export function validatePartnerCommissionLimits(
  cfg: Pick<
    PartnerCommissionConfig,
    | "ecosystem_fee_percent"
    | "partner_licenciado_direct_percent"
    | "partner_seller_percent"
    | "partner_network_l1_percent"
    | "partner_network_l2_percent"
    | "partner_network_l3_percent"
  >
): { valid: boolean; maxScenarioPercent: number; error?: string } {
  const eco = Math.max(0, Number(cfg.ecosystem_fee_percent) || 0);
  const licDirect = Math.max(0, Number(cfg.partner_licenciado_direct_percent) || 0);
  const seller = Math.max(0, Number(cfg.partner_seller_percent) || 0);
  const l1 = Math.max(0, Number(cfg.partner_network_l1_percent) || 0);
  const l2 = Math.max(0, Number(cfg.partner_network_l2_percent) || 0);
  const l3 = Math.max(0, Number(cfg.partner_network_l3_percent) || 0);

  const scenarioAffiliateChain = roundMoney(seller + l1 + l2 + l3);
  const scenarioLicenciadoDirect = roundMoney(licDirect + l2 + l3);
  const maxScenarioPercent = Math.max(
    scenarioAffiliateChain,
    scenarioLicenciadoDirect
  );

  if (maxScenarioPercent > eco) {
    return {
      valid: false,
      maxScenarioPercent,
      error: `A soma máxima das comissões de parceiros (${maxScenarioPercent.toFixed(
        2
      )}%) não pode ultrapassar a Taxa do Ecossistema (${eco.toFixed(2)}%).`,
    };
  }

  return { valid: true, maxScenarioPercent };
}

/**
 * Motor puro de cálculo de comissões MMN (até 3 níveis).
 * Regras oficiais AXPet:
 * - Embaixador e Afiliado NUNCA acumulam na mesma venda.
 * - Venda direta de Licenciado: N0 = licenciado_direct (3%), depois Licenciados acima em N2 (0%) e N3 (0%).
 * - Venda de Embaixador ou Afiliado: N0 = seller (2%), depois Licenciados acima em N1 (1%), N2 (0%) e N3 (0%).
 * - Parceiro inativo (status !== 'active') perde a comissão para a AXPet quando partner_inactive_forfeits_commission = true.
 * - Teto absoluto: nunca ultrapassa ecosystem_fee_amount.
 */
export function calculatePartnerCommissions({
  grossAmount,
  ecosystemFeeAmount,
  seller,
  uplineChain,
  payerUserId,
  config = DEFAULT_PARTNER_COMMISSION_CONFIG,
}: {
  grossAmount: number;
  ecosystemFeeAmount: number;
  seller: PartnerChainNode | null;
  uplineChain: PartnerChainNode[];
  payerUserId?: string | null;
  config?: Partial<PartnerCommissionConfig>;
}): PartnerCommissionCalculationResult {
  const cfg: PartnerCommissionConfig = {
    ...DEFAULT_PARTNER_COMMISSION_CONFIG,
    ...config,
  };

  if (!seller || grossAmount <= 0 || ecosystemFeeAmount <= 0) {
    return {
      attributedPartnerId: null,
      attributedCode: null,
      entries: [],
      totalPartnerCommissions: 0,
      forfeitedToAxpet: 0,
    };
  }

  // Evita auto-indicação (comprador usando o próprio cupom/link)
  if (payerUserId && seller.user_id === payerUserId) {
    return {
      attributedPartnerId: null,
      attributedCode: null,
      entries: [],
      totalPartnerCommissions: 0,
      forfeitedToAxpet: 0,
    };
  }

  const gross = roundMoney(grossAmount);
  const maxPool = roundMoney(ecosystemFeeAmount);

  const candidates: Array<{
    node: PartnerChainNode;
    level: 0 | 1 | 2 | 3;
    percent: number;
  }> = [];

  // Filtra apenas Licenciados na cadeia acima (Embaixador e Afiliado não recebem bônus de rede)
  const uplineLicenciados = uplineChain.filter(
    (u) => u.partner_type === "licenciado" && u.id !== seller.id
  );

  if (seller.partner_type === "licenciado") {
    candidates.push({
      node: seller,
      level: 0,
      percent: Math.max(0, Number(cfg.partner_licenciado_direct_percent) || 0),
    });
    if (uplineLicenciados[0]) {
      candidates.push({
        node: uplineLicenciados[0],
        level: 2,
        percent: Math.max(0, Number(cfg.partner_network_l2_percent) || 0),
      });
    }
    if (uplineLicenciados[1]) {
      candidates.push({
        node: uplineLicenciados[1],
        level: 3,
        percent: Math.max(0, Number(cfg.partner_network_l3_percent) || 0),
      });
    }
  } else {
    // Embaixador ou Afiliado
    candidates.push({
      node: seller,
      level: 0,
      percent: Math.max(0, Number(cfg.partner_seller_percent) || 0),
    });
    if (uplineLicenciados[0]) {
      candidates.push({
        node: uplineLicenciados[0],
        level: 1,
        percent: Math.max(0, Number(cfg.partner_network_l1_percent) || 0),
      });
    }
    if (uplineLicenciados[1]) {
      candidates.push({
        node: uplineLicenciados[1],
        level: 2,
        percent: Math.max(0, Number(cfg.partner_network_l2_percent) || 0),
      });
    }
    if (uplineLicenciados[2]) {
      candidates.push({
        node: uplineLicenciados[2],
        level: 3,
        percent: Math.max(0, Number(cfg.partner_network_l3_percent) || 0),
      });
    }
  }

  const entries: CalculatedPartnerCommission[] = [];
  let runningTotal = 0;
  let forfeitedToAxpet = 0;

  for (const cand of candidates) {
    if (cand.percent <= 0) continue;
    const rawAmount = roundMoney((gross * cand.percent) / 100);
    if (rawAmount <= 0) continue;

    // Regra de inatividade: parceiro inativo perde comissão para a AXPet
    if (cfg.partner_inactive_forfeits_commission && cand.node.status !== "active") {
      forfeitedToAxpet = roundMoney(forfeitedToAxpet + rawAmount);
      continue;
    }

    // Trava absoluta no teto da Taxa do Ecossistema
    const remainingPool = roundMoney(maxPool - runningTotal);
    if (remainingPool <= 0) break;

    const grantedAmount = Math.min(rawAmount, remainingPool);
    runningTotal = roundMoney(runningTotal + grantedAmount);

    entries.push({
      partnerId: cand.node.id,
      partnerCode: cand.node.coupon_code,
      partnerType: cand.node.partner_type,
      level: cand.level,
      percent: cand.percent,
      amount: grantedAmount,
    });
  }

  return {
    attributedPartnerId: seller.id,
    attributedCode: seller.coupon_code,
    entries,
    totalPartnerCommissions: runningTotal,
    forfeitedToAxpet,
  };
}

/**
 * Resolve o parceiro vendedor e sua cadeia de padrinhos (upline) no banco.
 * Prioridade: cupom manual > cookie axpet_ref.
 */
export async function resolvePartnerChainFromCode(
  admin: SupabaseClient,
  rawCode?: string | null
): Promise<{ seller: PartnerChainNode | null; uplineChain: PartnerChainNode[] }> {
  const clean = sanitizePartnerCode(rawCode || "");
  if (clean.length < 3) {
    return { seller: null, uplineChain: [] };
  }

  const { data: sellerRow } = await admin
    .from("partners")
    .select(
      "id, user_id, partner_type, status, referral_code, coupon_code, sponsor_partner_id"
    )
    .or(`coupon_code.eq.${clean},referral_code.eq.${clean}`)
    .maybeSingle();

  if (!sellerRow) {
    return { seller: null, uplineChain: [] };
  }

  const seller = sellerRow as PartnerChainNode;
  const uplineChain: PartnerChainNode[] = [];
  const visited = new Set<string>([seller.id]);
  let currentSponsorId = seller.sponsor_partner_id;

  // Sobe no máximo 6 saltos para encontrar até 3 Licenciados acima (proteção contra ciclos)
  for (let hop = 0; hop < 6 && currentSponsorId; hop++) {
    if (visited.has(currentSponsorId)) break;
    visited.add(currentSponsorId);

    const { data: sponsorRow } = await admin
      .from("partners")
      .select(
        "id, user_id, partner_type, status, referral_code, coupon_code, sponsor_partner_id"
      )
      .eq("id", currentSponsorId)
      .maybeSingle();

    if (!sponsorRow) break;
    const node = sponsorRow as PartnerChainNode;
    uplineChain.push(node);
    currentSponsorId = node.sponsor_partner_id;
  }

  return { seller, uplineChain };
}

/**
 * Grava as comissões calculadas em partner_commissions vinculadas a um sale_split.
 */
export async function insertPartnerCommissions(
  admin: SupabaseClient,
  {
    saleSplitId,
    entries,
    releaseDays,
    immediateConfirmed = false,
  }: {
    saleSplitId: string;
    entries: CalculatedPartnerCommission[];
    releaseDays: number;
    immediateConfirmed?: boolean;
  }
): Promise<void> {
  if (!entries.length) return;

  const safeDays = Math.max(0, Number(releaseDays) || 0);
  const releaseAt = new Date(
    Date.now() + safeDays * 24 * 60 * 60 * 1000
  ).toISOString();
  const initialStatus =
    immediateConfirmed && safeDays === 0 ? "available" : "pending";

  await admin.from("partner_commissions").insert(
    entries.map((e) => ({
      sale_split_id: saleSplitId,
      partner_id: e.partnerId,
      level: e.level,
      percent: e.percent,
      amount: e.amount,
      status: initialStatus,
      release_at: releaseAt,
    }))
  );
}

/**
 * Estorna automaticamente comissões vinculadas a um pagamento reembolsado/cancelado.
 */
export async function reversePartnerCommissionsByPayment(
  admin: SupabaseClient,
  paymentId: string
): Promise<void> {
  const { data: splits } = await admin
    .from("sale_splits")
    .select("id")
    .eq("payment_id", paymentId);

  const splitIds = (splits ?? []).map((s) => s.id as string);
  if (!splitIds.length) return;

  await admin
    .from("partner_commissions")
    .update({ status: "reversed" })
    .in("sale_split_id", splitIds)
    .neq("status", "paid");
}

/**
 * Marca como 'available' comissões cujo release_at já venceu após confirmação do pagamento.
 */
export async function releaseDueCommissionsByPayment(
  admin: SupabaseClient,
  paymentId: string
): Promise<void> {
  const { data: splits } = await admin
    .from("sale_splits")
    .select("id")
    .eq("payment_id", paymentId);

  const splitIds = (splits ?? []).map((s) => s.id as string);
  if (!splitIds.length) return;

  await admin
    .from("partner_commissions")
    .update({ status: "available" })
    .in("sale_split_id", splitIds)
    .eq("status", "pending")
    .lte("release_at", new Date().toISOString());
}

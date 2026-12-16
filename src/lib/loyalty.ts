import { roundMoney } from "@/lib/ecosystem-fees";

export type LoyaltyMode = "none" | "points" | "cashback" | "both";

export interface LoyaltyCheckoutInput {
  subtotal: number;
  deliveryFee: number;
  isClubMember: boolean;
  providerClubDiscountPercent: number;
  providerLoyaltyMode: LoyaltyMode;
  providerCashbackPercent: number;
  providerPointsPerBrl: number;
  availableCashback: number;
  availablePoints: number;
  useCashback: boolean;
  usePoints: boolean;
  pointValueBrl: number;
  maxRedeemPercent: number;
}

export interface LoyaltyCheckoutResult {
  subtotal: number;
  deliveryFee: number;
  clubDiscountPercent: number;
  clubDiscountAmount: number;
  cashbackRedeemed: number;
  pointsRedeemed: number;
  pointsDiscountAmount: number;
  totalDiscounts: number;
  finalPayableAmount: number;
  cashbackEarned: number;
  pointsEarned: number;
}

/**
 * Calcula centavo por centavo descontos do Clube, resgate de Cashback e Pontos,
 * valor final a pagar e novos créditos (Cashback/Pontos) ganhos na compra.
 * Regras:
 * - Desconto do Clube aplica sobre o subtotal da loja (se tutor for membro ativo).
 * - Resgate combinado (cashback + pontos) respeita o teto configurável loyalty_max_redeem_percent
 *   sobre o subtotal após desconto do Clube (0% = sem limite, limitado ao subtotal).
 * - Cashback e Pontos ganhos são calculados sobre o valor efetivamente pago em produtos
 *   (subtotal líquido após descontos/resgates, excluindo frete).
 */
export function calculateLoyaltyCheckout(
  input: LoyaltyCheckoutInput
): LoyaltyCheckoutResult {
  const subtotal = Math.max(0, roundMoney(input.subtotal));
  const deliveryFee = Math.max(0, roundMoney(input.deliveryFee));
  const clubPct = input.isClubMember
    ? Math.min(50, Math.max(0, Number(input.providerClubDiscountPercent) || 0))
    : 0;

  const clubDiscountAmount = roundMoney((subtotal * clubPct) / 100);
  const afterClub = Math.max(0, roundMoney(subtotal - clubDiscountAmount));

  const maxRedeemPct = Math.min(
    100,
    Math.max(0, Number(input.maxRedeemPercent) || 0)
  );
  const maxRedeemCap =
    maxRedeemPct === 0
      ? afterClub
      : roundMoney((afterClub * maxRedeemPct) / 100);

  let remainingRedeemCap = maxRedeemCap;
  let cashbackRedeemed = 0;
  let pointsRedeemed = 0;
  let pointsDiscountAmount = 0;

  if (input.useCashback && input.availableCashback > 0 && remainingRedeemCap > 0) {
    cashbackRedeemed = roundMoney(
      Math.min(Math.max(0, input.availableCashback), remainingRedeemCap)
    );
    remainingRedeemCap = Math.max(
      0,
      roundMoney(remainingRedeemCap - cashbackRedeemed)
    );
  }

  const ptVal = Math.max(0.0001, Number(input.pointValueBrl) || 0.05);
  if (input.usePoints && input.availablePoints > 0 && remainingRedeemCap > 0) {
    const maxPtsByCap = Math.floor(remainingRedeemCap / ptVal);
    pointsRedeemed = Math.min(
      Math.max(0, Math.floor(input.availablePoints)),
      maxPtsByCap
    );
    pointsDiscountAmount = roundMoney(pointsRedeemed * ptVal);
  }

  const totalDiscounts = roundMoney(
    clubDiscountAmount + cashbackRedeemed + pointsDiscountAmount
  );
  const netProductPaid = Math.max(0, roundMoney(subtotal - totalDiscounts));
  const finalPayableAmount = roundMoney(netProductPaid + deliveryFee);

  const earnsCashback =
    input.providerLoyaltyMode === "cashback" ||
    input.providerLoyaltyMode === "both";
  const earnsPoints =
    input.providerLoyaltyMode === "points" ||
    input.providerLoyaltyMode === "both";

  const cashbackEarned = earnsCashback
    ? roundMoney(
        (netProductPaid * Math.max(0, Number(input.providerCashbackPercent) || 0)) /
          100
      )
    : 0;
  const pointsEarned = earnsPoints
    ? Math.floor(
        netProductPaid * Math.max(0, Number(input.providerPointsPerBrl) || 0)
      )
    : 0;

  return {
    subtotal,
    deliveryFee,
    clubDiscountPercent: clubPct,
    clubDiscountAmount,
    cashbackRedeemed,
    pointsRedeemed,
    pointsDiscountAmount,
    totalDiscounts,
    finalPayableAmount,
    cashbackEarned,
    pointsEarned,
  };
}

export const LOYALTY_MODE_LABELS: Record<LoyaltyMode, string> = {
  none: "Desativado",
  points: "Somente Pontos",
  cashback: "Somente Cashback",
  both: "Pontos + Cashback",
};

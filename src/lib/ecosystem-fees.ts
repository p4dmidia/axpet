export type PaymentMethod = "pix" | "credit_card" | "boleto";

export interface EcosystemFeeConfig {
  fee_pix_percent: number;
  fee_credit_card_percent: number;
  fee_boleto_percent: number;
  ecosystem_fee_percent: number;
}

export const DEFAULT_ECOSYSTEM_FEES: EcosystemFeeConfig = {
  fee_pix_percent: 0.99,
  fee_credit_card_percent: 4.99,
  fee_boleto_percent: 3.99,
  ecosystem_fee_percent: 10.0,
};

export interface EcosystemSplitResult {
  grossAmount: number;
  method: PaymentMethod;
  paymentFeePercent: number;
  paymentFeeAmount: number;
  ecosystemFeePercent: number;
  ecosystemFeeAmount: number;
  totalFeePercent: number;
  totalFeeAmount: number;
  providerNetAmount: number;
  partnerCommissionsTotal: number;
  axpetNetAmount: number;
}

export function roundMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function getPaymentFeePercent(
  method: PaymentMethod,
  config: EcosystemFeeConfig
): number {
  if (method === "pix") return Math.max(0, Number(config.fee_pix_percent ?? 0.99));
  if (method === "credit_card") {
    return Math.max(0, Number(config.fee_credit_card_percent ?? 4.99));
  }
  return Math.max(0, Number(config.fee_boleto_percent ?? 3.99));
}

/**
 * Calcula a divisão exata centavo por centavo de uma venda no ecossistema AXPET:
 * - Taxa do meio de pagamento (Pix / Cartão / Boleto)
 * - Taxa do ecossistema (padrão 10%)
 * - Repasse líquido para empresa/profissional = bruto - taxa financeira - taxa ecossistema
 * - Comissões de parceiros saem de dentro da taxa do ecossistema
 * - Líquido AXPet = taxa do ecossistema - comissões de parceiros
 */
export function calculateEcosystemSplit({
  grossAmount,
  method,
  config = DEFAULT_ECOSYSTEM_FEES,
  partnerCommissionsTotal = 0,
}: {
  grossAmount: number;
  method: PaymentMethod;
  config?: Partial<EcosystemFeeConfig>;
  partnerCommissionsTotal?: number;
}): EcosystemSplitResult {
  const merged: EcosystemFeeConfig = {
    fee_pix_percent:
      config.fee_pix_percent ?? DEFAULT_ECOSYSTEM_FEES.fee_pix_percent,
    fee_credit_card_percent:
      config.fee_credit_card_percent ??
      DEFAULT_ECOSYSTEM_FEES.fee_credit_card_percent,
    fee_boleto_percent:
      config.fee_boleto_percent ?? DEFAULT_ECOSYSTEM_FEES.fee_boleto_percent,
    ecosystem_fee_percent:
      config.ecosystem_fee_percent ??
      DEFAULT_ECOSYSTEM_FEES.ecosystem_fee_percent,
  };

  const gross = Math.max(0, roundMoney(grossAmount));
  const paymentFeePercent = getPaymentFeePercent(method, merged);
  const ecosystemFeePercent = Math.max(0, Number(merged.ecosystem_fee_percent));

  const paymentFeeAmount = roundMoney((gross * paymentFeePercent) / 100);
  const ecosystemFeeAmount = roundMoney((gross * ecosystemFeePercent) / 100);
  const totalFeeAmount = roundMoney(paymentFeeAmount + ecosystemFeeAmount);
  const providerNetAmount = Math.max(0, roundMoney(gross - totalFeeAmount));

  const safePartnerComm = Math.min(
    ecosystemFeeAmount,
    Math.max(0, roundMoney(partnerCommissionsTotal))
  );
  const axpetNetAmount = Math.max(
    0,
    roundMoney(ecosystemFeeAmount - safePartnerComm)
  );

  return {
    grossAmount: gross,
    method,
    paymentFeePercent,
    paymentFeeAmount,
    ecosystemFeePercent,
    ecosystemFeeAmount,
    totalFeePercent: roundMoney(paymentFeePercent + ecosystemFeePercent),
    totalFeeAmount,
    providerNetAmount,
    partnerCommissionsTotal: safePartnerComm,
    axpetNetAmount,
  };
}

export type PayoutMethod = "pix" | "boleto" | "credit_card";

export interface PayoutScheduleSettings {
  payout_release_days?: number | null;
  payout_release_days_pix?: number | null;
  payout_release_days_boleto?: number | null;
  payout_release_days_credit_card?: number | null;
}

export const DEFAULT_PAYOUT_RELEASE_DAYS = {
  pix: 2,
  boleto: 4,
  credit_card: 35,
} as const;

export function resolvePayoutReleaseDays(
  method: string,
  settings?: PayoutScheduleSettings | null
): number {
  const pixFallback = Math.max(
    0,
    Number(settings?.payout_release_days ?? DEFAULT_PAYOUT_RELEASE_DAYS.pix)
  );

  if (method === "credit_card") {
    const val = settings?.payout_release_days_credit_card;
    return Math.max(
      0,
      val !== undefined && val !== null
        ? Number(val)
        : DEFAULT_PAYOUT_RELEASE_DAYS.credit_card
    );
  }

  if (method === "boleto") {
    const val = settings?.payout_release_days_boleto;
    return Math.max(
      0,
      val !== undefined && val !== null
        ? Number(val)
        : DEFAULT_PAYOUT_RELEASE_DAYS.boleto
    );
  }

  const val = settings?.payout_release_days_pix;
  return Math.max(0, val !== undefined && val !== null ? Number(val) : pixFallback);
}

export function computeReleaseAtIso(
  method: string,
  settings?: PayoutScheduleSettings | null,
  baseDateMs: number = Date.now()
): string {
  const days = resolvePayoutReleaseDays(method, settings);
  return new Date(baseDateMs + days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Calcula data de liberação segura a partir da data real de crédito informada pelo Asaas
 * (`creditDate` ou `estimatedCreditDate`, no formato YYYY-MM-DD), somando margem operacional
 * (padrão 2 dias) e nunca liberando antes de `existingReleaseAt`.
 */
export function computeSafeReleaseAtFromAsaas({
  asaasCreditDate,
  existingReleaseAt,
  safetyMarginDays = 2,
}: {
  asaasCreditDate?: string | null;
  existingReleaseAt?: string | null;
  safetyMarginDays?: number;
}): string | null {
  if (!asaasCreditDate || !/^\d{4}-\d{2}-\d{2}/.test(asaasCreditDate)) {
    return existingReleaseAt ?? null;
  }

  // Usa 12:00 UTC da data de crédito para evitar deslocamento de fuso
  const creditMs = Date.parse(`${asaasCreditDate.slice(0, 10)}T12:00:00.000Z`);
  if (!Number.isFinite(creditMs)) {
    return existingReleaseAt ?? null;
  }

  const targetMs = creditMs + Math.max(0, safetyMarginDays) * 24 * 60 * 60 * 1000;
  const existingMs = existingReleaseAt ? Date.parse(existingReleaseAt) : 0;
  const finalMs = Number.isFinite(existingMs) ? Math.max(targetMs, existingMs) : targetMs;
  return new Date(finalMs).toISOString();
}

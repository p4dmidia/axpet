import { roundMoney } from "@/lib/ecosystem-fees";

export type EventFeeMode = "add" | "deduct";

export interface EventTicketPricingResult {
  unitTicketPrice: number;
  quantity: number;
  subtotalTickets: number;
  feePercent: number;
  feeMode: EventFeeMode;
  unitPlatformFee: number;
  totalPlatformFee: number;
  unitBuyerTotal: number;
  buyerTotal: number;
  unitPromoterNet: number;
  promoterNet: number;
}

/**
 * Calcula centavo por centavo o preço de ingressos de eventos AXPet:
 * - Modo "add" (somar ao comprador):
 *     Ex.: ingresso R$ 50,00 + taxa 10% (R$ 5,00) -> comprador paga R$ 55,00, promotor recebe R$ 50,00, AXPet R$ 5,00.
 * - Modo "deduct" (descontar do promotor):
 *     Ex.: ingresso R$ 50,00, taxa 10% (R$ 5,00) -> comprador paga R$ 50,00, promotor recebe R$ 45,00, AXPet R$ 5,00.
 * - Valor 0 = gratuito (sem taxa).
 */
export function calculateEventTicketPricing({
  ticketPrice,
  quantity = 1,
  feePercent = 10,
  feeMode = "add",
}: {
  ticketPrice: number;
  quantity?: number;
  feePercent?: number;
  feeMode?: EventFeeMode;
}): EventTicketPricingResult {
  const unitPrice = Math.max(0, roundMoney(ticketPrice));
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  const pct = Math.max(0, Number(feePercent) || 0);

  const unitPlatformFee =
    unitPrice === 0 ? 0 : roundMoney((unitPrice * pct) / 100);
  const unitBuyerTotal =
    feeMode === "add" ? roundMoney(unitPrice + unitPlatformFee) : unitPrice;
  const unitPromoterNet =
    feeMode === "add"
      ? unitPrice
      : Math.max(0, roundMoney(unitPrice - unitPlatformFee));

  const subtotalTickets = roundMoney(unitPrice * qty);
  const totalPlatformFee = roundMoney(unitPlatformFee * qty);
  const buyerTotal = roundMoney(unitBuyerTotal * qty);
  const promoterNet = roundMoney(unitPromoterNet * qty);

  return {
    unitTicketPrice: unitPrice,
    quantity: qty,
    subtotalTickets,
    feePercent: pct,
    feeMode,
    unitPlatformFee,
    totalPlatformFee,
    unitBuyerTotal,
    buyerTotal,
    unitPromoterNet,
    promoterNet,
  };
}

export function generateTicketQrToken(eventSlug: string): string {
  const prefix = eventSlug
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6) || "AXPET";
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
  return `EVT-${prefix}-${rand}`;
}

export const EVENT_CATEGORIES = [
  "Encontro Pet",
  "Feira de Adoção",
  "Palestra / Workshop",
  "Cãominhada",
  "Competição / Agility",
  "Evento Beneficente",
  "Outro",
] as const;

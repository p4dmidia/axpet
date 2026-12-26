"use client";

import { Calculator } from "lucide-react";
import { formatCurrencyBRL } from "@/lib/utils";

export interface PlatformFeeTable {
  ecosystemPercent: number;
  pixPercent: number;
  boletoPercent: number;
  creditCardPercent: number;
  pixDays: number;
  boletoDays: number;
  creditCardDays: number;
}

export const DEFAULT_FEE_TABLE: PlatformFeeTable = {
  ecosystemPercent: 10,
  pixPercent: 0.99,
  boletoPercent: 3.99,
  creditCardPercent: 4.99,
  pixDays: 2,
  boletoDays: 4,
  creditCardDays: 35,
};

function calcNet(gross: number, ecoPct: number, methodPct: number) {
  const totalPct = ecoPct + methodPct;
  const fee = Math.round(gross * (totalPct / 100) * 100) / 100;
  const net = Math.max(0, Math.round((gross - fee) * 100) / 100);
  return { totalPct, fee, net };
}

export function FeeSimulatorBox({
  price,
  fees = DEFAULT_FEE_TABLE,
}: {
  price: number;
  fees?: PlatformFeeTable;
}) {
  const validPrice = Number.isFinite(price) && price > 0 ? price : 0;

  const pix = calcNet(validPrice, fees.ecosystemPercent, fees.pixPercent);
  const boleto = calcNet(validPrice, fees.ecosystemPercent, fees.boletoPercent);
  const card = calcNet(
    validPrice,
    fees.ecosystemPercent,
    fees.creditCardPercent
  );

  return (
    <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 text-xs">
      <p className="inline-flex items-center gap-1.5 font-extrabold text-[#5B1A7E]">
        <Calculator className="h-4 w-4 text-[#FF7A00]" />
        Simulação de comissão e repasse líquido
        {validPrice > 0 ? ` (sobre ${formatCurrencyBRL(validPrice)})` : ""}
      </p>
      <p className="mt-0.5 text-[11px] text-[#6E6A78]">
        Taxa do ecossistema AXPET ({fees.ecosystemPercent}%) + taxa do meio de
        pagamento:
      </p>

      <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-[#22A861]/25 bg-white p-2.5">
          <p className="font-bold text-[#3D0F57]">
            PIX ({pix.totalPct.toFixed(2)}% • D+{fees.pixDays})
          </p>
          {validPrice > 0 ? (
            <>
              <p className="mt-0.5 text-sm font-extrabold text-[#22A861]">
                Você recebe {formatCurrencyBRL(pix.net)}
              </p>
              <p className="text-[10px] text-[#6E6A78]">
                Taxas: -{formatCurrencyBRL(pix.fee)}
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-[11px] text-[#6E6A78]">
              Digite um preço para simular
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#5B1A7E]/15 bg-white p-2.5">
          <p className="font-bold text-[#3D0F57]">
            Boleto ({boleto.totalPct.toFixed(2)}% • D+{fees.boletoDays})
          </p>
          {validPrice > 0 ? (
            <>
              <p className="mt-0.5 text-sm font-extrabold text-[#5B1A7E]">
                Você recebe {formatCurrencyBRL(boleto.net)}
              </p>
              <p className="text-[10px] text-[#6E6A78]">
                Taxas: -{formatCurrencyBRL(boleto.fee)}
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-[11px] text-[#6E6A78]">
              Digite um preço para simular
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#FF7A00]/25 bg-white p-2.5">
          <p className="font-bold text-[#3D0F57]">
            Cartão ({card.totalPct.toFixed(2)}% • D+{fees.creditCardDays})
          </p>
          {validPrice > 0 ? (
            <>
              <p className="mt-0.5 text-sm font-extrabold text-[#FF7A00]">
                Você recebe {formatCurrencyBRL(card.net)}
              </p>
              <p className="text-[10px] text-[#6E6A78]">
                Taxas: -{formatCurrencyBRL(card.fee)}
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-[11px] text-[#6E6A78]">
              Digite um preço para simular
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

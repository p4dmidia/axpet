"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Award,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Network,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";
import {
  PARTNER_STATUS_META,
  PARTNER_TYPE_META,
  type PartnerMaterialRow,
  type PartnerRow,
  type PartnerStatus,
  type PartnerType,
} from "@/lib/partners";

export interface PartnerCommissionItem {
  id: string;
  level: 0 | 1 | 2 | 3;
  percent: number;
  amount: number;
  status: "pending" | "available" | "paid" | "reversed";
  release_at: string;
  paid_at: string | null;
  payout_receipt_url: string | null;
  payout_notes: string | null;
  created_at: string;
  sale_gross_amount: number;
}

export interface NetworkNodeSummary {
  id: string;
  name: string;
  partner_type: PartnerType;
  status: PartnerStatus;
  coupon_code: string;
  created_at: string;
}

const LEVEL_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: "Venda Direta",
  1: "Rede Nível 1",
  2: "Rede Nível 2",
  3: "Rede Nível 3",
};

const COMM_STATUS_LABELS: Record<
  "pending" | "available" | "paid" | "reversed",
  { label: string; className: string }
> = {
  pending: { label: "A liberar", className: "bg-[#FFB800]/20 text-[#9A6B00]" },
  available: {
    label: "Disponível",
    className: "bg-[#5B1A7E]/12 text-[#5B1A7E]",
  },
  paid: { label: "Paga", className: "bg-[#22A861]/15 text-[#197A46]" },
  reversed: { label: "Estornada", className: "bg-[#E5484D]/15 text-[#E5484D]" },
};

export function PartnerDashboardClient({
  partner,
  commissions,
  materials,
  networkL1,
  networkL2,
  networkL3,
  appBaseUrl,
}: {
  partner: PartnerRow;
  commissions: PartnerCommissionItem[];
  materials: PartnerMaterialRow[];
  networkL1: NetworkNodeSummary[];
  networkL2: NetworkNodeSummary[];
  networkL3: NetworkNodeSummary[];
  appBaseUrl: string;
}) {
  const [copied, setCopied] = useState<"link" | "coupon" | null>(null);
  const [activeLevelTab, setActiveLevelTab] = useState<1 | 2 | 3>(1);

  const shareBase = appBaseUrl.replace(/\/$/, "");
  const referralUrl = `${shareBase}/?ref=${partner.referral_code}`;

  function copyText(kind: "link" | "coupon", value: string) {
    navigator.clipboard.writeText(value);
    setCopied(kind);
    setTimeout(() => setCopied(null), 2200);
  }

  const nowMs = Date.now();
  let totalPending = 0;
  let totalAvailable = 0;
  let totalPaid = 0;
  const earnedByLevel: Record<0 | 1 | 2 | 3, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

  for (const c of commissions) {
    if (c.status === "reversed") continue;
    earnedByLevel[c.level] += c.amount;
    if (c.status === "paid") {
      totalPaid += c.amount;
    } else if (
      c.status === "available" ||
      new Date(c.release_at).getTime() <= nowMs
    ) {
      totalAvailable += c.amount;
    } else {
      totalPending += c.amount;
    }
  }

  const currentNetworkList =
    activeLevelTab === 1
      ? networkL1
      : activeLevelTab === 2
      ? networkL2
      : networkL3;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#FF7A00] uppercase">
            <Award className="h-4 w-4" />
            Exército AXPet • {PARTNER_TYPE_META[partner.partner_type].label}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
            Painel do Parceiro
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              PARTNER_STATUS_META[partner.status].badgeClass
            }`}
          >
            {PARTNER_STATUS_META[partner.status].label}
          </span>
          <Link
            href="/parceiros"
            className="inline-flex h-9 items-center rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
          >
            Regras do Programa
          </Link>
        </div>
      </div>

      {/* Resumo Financeiro */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-axpet p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6A78]">
            <span>A liberar (prazo)</span>
            <Clock className="h-4 w-4 text-[#FFB800]" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold text-[#9A6B00]">
            {formatCurrencyBRL(totalPending)}
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6A78]">
            <span>Disponível p/ pagamento</span>
            <Wallet className="h-4 w-4 text-[#5B1A7E]" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold text-[#5B1A7E]">
            {formatCurrencyBRL(totalAvailable)}
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6A78]">
            <span>Total já pago</span>
            <TrendingUp className="h-4 w-4 text-[#22A861]" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold text-[#197A46]">
            {formatCurrencyBRL(totalPaid)}
          </p>
        </div>

        <div className="card-axpet p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6A78]">
            <span>Comissões registradas</span>
            <Award className="h-4 w-4 text-[#FF7A00]" />
          </div>
          <p className="font-display mt-2 text-2xl font-extrabold text-[#FF7A00]">
            {commissions.filter((c) => c.status !== "reversed").length}
          </p>
        </div>
      </div>

      {/* Link e Cupom */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card-axpet space-y-2 p-5">
          <p className="text-xs font-bold text-[#6E6A78]">
            Seu link exclusivo de indicação
          </p>
          <p className="break-all text-sm font-extrabold text-[#5B1A7E]">
            {referralUrl}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyText("link", referralUrl)}
          >
            {copied === "link" ? (
              <>
                <Check className="h-4 w-4 text-[#22A861]" />
                Link copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar link
              </>
            )}
          </Button>
        </div>

        <div className="card-axpet space-y-2 p-5">
          <p className="text-xs font-bold text-[#6E6A78]">
            Seu cupom de indicação (também funciona no checkout)
          </p>
          <p className="text-2xl font-extrabold tracking-wider text-[#FF7A00]">
            {partner.coupon_code}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyText("coupon", partner.coupon_code)}
          >
            {copied === "coupon" ? (
              <>
                <Check className="h-4 w-4 text-[#22A861]" />
                Cupom copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar cupom
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Árvore MMN em 3 Níveis */}
      <section className="card-axpet space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display inline-flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
              <Network className="h-5 w-5 text-[#FF7A00]" />
              Sua Rede de Parceiros (até 3 níveis)
            </h2>
            <p className="text-xs text-[#6E6A78]">
              Compartilhe seu link para convidar novos Embaixadores, Afiliados e
              Licenciados para sua rede.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          {([0, 1, 2, 3] as const).map((lvl) => (
            <div
              key={lvl}
              className="rounded-2xl border border-[#5B1A7E]/12 bg-[#FBF8FD] p-3.5"
            >
              <p className="text-[11px] font-bold text-[#6E6A78]">
                {LEVEL_LABELS[lvl]}
              </p>
              <p className="font-display mt-1 text-lg font-extrabold text-[#5B1A7E]">
                {formatCurrencyBRL(earnedByLevel[lvl])}
              </p>
              {lvl > 0 && (
                <p className="text-[11px] text-[#6E6A78]">
                  {lvl === 1
                    ? networkL1.length
                    : lvl === 2
                    ? networkL2.length
                    : networkL3.length}{" "}
                  parceiro(s)
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {([1, 2, 3] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setActiveLevelTab(lvl)}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold cursor-pointer ${
                activeLevelTab === lvl
                  ? "bg-[#5B1A7E] text-white"
                  : "bg-[#EFE6F7] text-[#5B1A7E]"
              }`}
            >
              Nível {lvl} (
              {lvl === 1
                ? networkL1.length
                : lvl === 2
                ? networkL2.length
                : networkL3.length}
              )
            </button>
          ))}
        </div>

        {currentNetworkList.length === 0 ? (
          <p className="rounded-2xl bg-[#FBF8FD] p-4 text-center text-xs text-[#6E6A78]">
            Nenhum parceiro cadastrado no Nível {activeLevelTab} ainda.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {currentNetworkList.map((node) => (
              <div
                key={node.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#5B1A7E]/12 bg-white p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-[#3D0F57]">
                    {node.name}
                  </p>
                  <p className="text-[11px] text-[#6E6A78]">
                    {PARTNER_TYPE_META[node.partner_type].label} • Código{" "}
                    <strong>{node.coupon_code}</strong>
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    PARTNER_STATUS_META[node.status].badgeClass
                  }`}
                >
                  {PARTNER_STATUS_META[node.status].label}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Extrato de Comissões */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Extrato de Comissões
        </h2>

        {commissions.length === 0 ? (
          <p className="rounded-2xl bg-[#FBF8FD] p-6 text-center text-sm text-[#6E6A78]">
            Você ainda não tem comissões registradas. Divulgue seu link ou cupom
            para começar a ganhar!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#5B1A7E]/15 text-[#6E6A78]">
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 pr-3">Origem</th>
                  <th className="py-2 pr-3">Venda</th>
                  <th className="py-2 pr-3">%</th>
                  <th className="py-2 pr-3">Comissão</th>
                  <th className="py-2 pr-3">Liberação</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#5B1A7E]/10">
                {commissions.map((c) => {
                  const effectiveStatus =
                    c.status === "pending" &&
                    new Date(c.release_at).getTime() <= nowMs
                      ? "available"
                      : c.status;
                  const meta = COMM_STATUS_LABELS[effectiveStatus];

                  return (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-3 whitespace-nowrap text-[#3D0F57]">
                        {new Date(c.created_at).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-[#5B1A7E]">
                        {LEVEL_LABELS[c.level]}
                      </td>
                      <td className="py-2.5 pr-3 text-[#6E6A78]">
                        {formatCurrencyBRL(c.sale_gross_amount)}
                      </td>
                      <td className="py-2.5 pr-3 text-[#3D0F57]">
                        {c.percent.toFixed(2).replace(".", ",")}%
                      </td>
                      <td className="py-2.5 pr-3 font-extrabold text-[#FF7A00]">
                        {formatCurrencyBRL(c.amount)}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap text-[#6E6A78]">
                        {new Date(c.release_at).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                          {c.payout_receipt_url && (
                            <a
                              href={c.payout_receipt_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B1A7E] underline"
                            >
                              Comprovante
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Materiais de divulgação */}
      {materials.length > 0 && (
        <section className="card-axpet space-y-3 p-6">
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Materiais de Divulgação
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {materials.map((m) => (
              <a
                key={m.id}
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 hover:bg-[#EFE6F7]"
              >
                <div>
                  <p className="text-sm font-bold text-[#3D0F57]">{m.title}</p>
                  {m.description && (
                    <p className="mt-0.5 text-xs text-[#6E6A78]">
                      {m.description}
                    </p>
                  )}
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#FF7A00]" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

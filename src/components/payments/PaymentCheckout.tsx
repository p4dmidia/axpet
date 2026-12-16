"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface CheckoutPaymentData {
  id: string;
  reference_type:
    | "appointment"
    | "order_group"
    | "partner_plan"
    | "event_order"
    | "club_subscription"
    | "ad_credits";
  method: "pix" | "credit_card" | "boleto";
  amount_total: number;
  platform_fee: number;
  payment_fee_percent?: number;
  payment_fee_amount?: number;
  ecosystem_fee_percent?: number;
  ecosystem_fee_amount?: number;
  provider_net: number;
  status: "pending" | "confirmed" | "failed" | "refunded";
  pix_qr_code: string | null;
  pix_copy_paste: string | null;
  invoice_url: string | null;
  isSandbox: boolean;
}

export function PaymentCheckout({
  payment,
}: {
  payment: CheckoutPaymentData;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(payment.status);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const destinationHref =
    payment.reference_type === "appointment"
      ? "/agenda"
      : payment.reference_type === "partner_plan"
      ? "/parceiros"
      : payment.reference_type === "event_order"
      ? "/ingressos"
      : payment.reference_type === "club_subscription"
      ? "/carteira"
      : payment.reference_type === "ad_credits"
      ? "/painel/anuncios"
      : "/pedidos";
  const destinationLabel =
    payment.reference_type === "appointment"
      ? "Ir para Minha Agenda"
      : payment.reference_type === "partner_plan"
      ? "Acompanhar minha inscrição"
      : payment.reference_type === "event_order"
      ? "Ver Meus Ingressos"
      : payment.reference_type === "club_subscription"
      ? "Abrir Minha Carteira e Clube"
      : payment.reference_type === "ad_credits"
      ? "Ir para Painel de Anúncios"
      : "Ir para Meus Pedidos";

  async function handleCopyPix() {
    if (!payment.pix_copy_paste) return;
    await navigator.clipboard.writeText(payment.pix_copy_paste);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleSandboxConfirm() {
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch(`/api/payments/${payment.id}/confirm-sandbox`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao confirmar pagamento.");
        return;
      }
      setStatus("confirmed");
      router.refresh();
    } catch {
      setError("Erro de conexão ao confirmar pagamento.");
    } finally {
      setConfirming(false);
    }
  }

  if (status === "confirmed") {
    return (
      <div className="card-axpet mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22A861]/15 text-[#22A861]">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <h1 className="font-display mt-4 text-3xl font-extrabold text-[#5B1A7E]">
          Pagamento confirmado!
        </h1>
        <p className="mt-2 text-sm text-[#6E6A78]">
          Valor pago:{" "}
          <strong className="text-[#FF7A00]">
            {formatCurrencyBRL(payment.amount_total)}
          </strong>{" "}
          via{" "}
          {payment.method === "pix"
            ? "PIX"
            : payment.method === "boleto"
            ? "Boleto"
            : "Cartão de Crédito"}
          .
        </p>
        <div className="mt-6">
          <Link
            href={destinationHref}
            className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
          >
            {destinationLabel}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card-axpet mx-auto max-w-xl space-y-6 p-6 sm:p-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E]">
            {payment.method === "pix" ? (
              <QrCode className="h-3.5 w-3.5 text-[#FF7A00]" />
            ) : (
              <CreditCard className="h-3.5 w-3.5 text-[#FF7A00]" />
            )}
            {payment.method === "pix"
              ? "Pagamento via PIX"
              : payment.method === "boleto"
              ? "Pagamento via Boleto"
              : "Cartão de Crédito"}
          </span>
          <h1 className="font-display mt-2 text-3xl font-extrabold text-[#5B1A7E]">
            {formatCurrencyBRL(payment.amount_total)}
          </h1>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#22A861]">
          <ShieldCheck className="h-4 w-4" />
          Asaas Split
        </span>
      </div>

      {payment.isSandbox && (
        <div className="rounded-2xl border border-[#FFB800]/40 bg-[#FFF7E6] p-3.5 text-xs font-semibold text-[#9A6B00]">
          <strong>Modo Sandbox local:</strong> a chave <code>ASAAS_API_KEY</code>{" "}
          ainda não foi configurada no <code>.env.local</code>. Você pode testar
          a confirmação instantânea abaixo — assim que adicionar a chave Asaas,
          o QR Code e o split real passam a ser gerados automaticamente.
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {payment.method === "pix" && payment.pix_copy_paste && (
        <div className="space-y-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-5 text-center">
          {payment.pix_qr_code ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={payment.pix_qr_code}
              alt="QR Code PIX"
              className="mx-auto h-48 w-48 rounded-xl border border-[#5B1A7E]/10 bg-white p-2"
            />
          ) : (
            <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl bg-white border border-[#5B1A7E]/15 text-[#5B1A7E]">
              <QrCode className="h-20 w-20" />
            </div>
          )}

          <p className="text-xs font-bold text-[#3D0F57]">PIX Copia e Cola:</p>
          <div className="rounded-xl border border-[#5B1A7E]/15 bg-white p-2.5 text-[11px] break-all text-[#6E6A78]">
            {payment.pix_copy_paste}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleCopyPix}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#22A861]" />
                Código copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar código PIX
              </>
            )}
          </Button>
        </div>
      )}

      {payment.invoice_url && (
        <a
          href={payment.invoice_url}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-brand-orange-gradient inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-white"
        >
          <ExternalLink className="h-4 w-4" />
          Abrir fatura segura no Asaas
        </a>
      )}

      {payment.isSandbox && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          loading={confirming}
          onClick={handleSandboxConfirm}
        >
          <CheckCircle2 className="h-5 w-5" />
          Simular pagamento confirmado (Sandbox)
        </Button>
      )}

      <div className="space-y-1 rounded-2xl bg-[#EFE6F7]/60 p-3.5 text-xs text-[#5B1A7E]">
        <p className="font-extrabold">Divisão transparente (Split AXPet):</p>
        <p>
          Repasse líquido ao profissional/empresa:{" "}
          <strong>{formatCurrencyBRL(payment.provider_net)}</strong>
        </p>
        {(payment.payment_fee_amount ?? 0) > 0 ||
        (payment.ecosystem_fee_amount ?? 0) > 0 ? (
          <p>
            Taxa financeira ({payment.payment_fee_percent ?? 0}%):{" "}
            <strong>
              {formatCurrencyBRL(payment.payment_fee_amount ?? 0)}
            </strong>{" "}
            • Taxa ecossistema ({payment.ecosystem_fee_percent ?? 0}%):{" "}
            <strong>
              {formatCurrencyBRL(payment.ecosystem_fee_amount ?? 0)}
            </strong>
          </p>
        ) : (
          <p>
            Taxas totais:{" "}
            <strong>{formatCurrencyBRL(payment.platform_fee)}</strong>
          </p>
        )}
      </div>
    </div>
  );
}

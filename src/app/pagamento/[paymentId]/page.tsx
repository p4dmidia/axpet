import { notFound, redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAsaasConfigured } from "@/lib/asaas";
import {
  PaymentCheckout,
  type CheckoutPaymentData,
} from "@/components/payments/PaymentCheckout";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pagamento — AXPET",
};

export default async function PagamentoPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  const { paymentId } = await params;
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect(`/entrar?next=/pagamento/${paymentId}`);
  }

  const supabase = await createClient();
  const { data: payment } = await supabase
    .from("payments")
    .select(
      "id, reference_type, method, amount_total, platform_fee, payment_fee_percent, payment_fee_amount, ecosystem_fee_percent, ecosystem_fee_amount, provider_net, status, pix_qr_code, pix_copy_paste, invoice_url"
    )
    .eq("id", paymentId)
    .eq("payer_id", currentUser.userId)
    .maybeSingle();

  if (!payment) {
    notFound();
  }

  const checkoutData: CheckoutPaymentData = {
    id: payment.id,
    reference_type: payment.reference_type as
      | "appointment"
      | "order_group"
      | "partner_plan"
      | "event_order"
      | "club_subscription"
      | "ad_credits",
    method: payment.method as "pix" | "credit_card" | "boleto",
    amount_total: Number(payment.amount_total || 0),
    platform_fee: Number(payment.platform_fee || 0),
    payment_fee_percent: Number(payment.payment_fee_percent || 0),
    payment_fee_amount: Number(payment.payment_fee_amount || 0),
    ecosystem_fee_percent: Number(payment.ecosystem_fee_percent || 0),
    ecosystem_fee_amount: Number(payment.ecosystem_fee_amount || 0),
    provider_net: Number(payment.provider_net || 0),
    status: payment.status as "pending" | "confirmed" | "failed" | "refunded",
    pix_qr_code: payment.pix_qr_code,
    pix_copy_paste: payment.pix_copy_paste,
    invoice_url: payment.invoice_url,
    isSandbox: !isAsaasConfigured(),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <PaymentCheckout payment={checkoutData} />
    </div>
  );
}

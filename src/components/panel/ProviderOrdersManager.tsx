"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Package, Truck, XCircle } from "lucide-react";
import { ORDER_STATUS_META } from "@/lib/order-labels";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface ProviderOrderRow {
  id: string;
  tutor_id: string;
  tutor_name: string;
  delivery_method: string;
  total_amount: number;
  provider_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
  items: { product_name: string; quantity: number; unit_price: number }[];
}

export function ProviderOrdersManager({
  initialOrders,
}: {
  initialOrders: ProviderOrderRow[];
}) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function changeStatus(
    order: ProviderOrderRow,
    nextStatus: "preparing" | "ready_or_shipped" | "delivered" | "cancelled"
  ) {
    setBusyId(order.id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível atualizar o pedido.");
        return;
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (orders.length === 0) {
    return (
      <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
        Nenhum pedido recebido na sua loja ainda.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 px-4 py-3 text-sm font-semibold text-[#E5484D]">
          {errorMsg}
        </div>
      )}
      {orders.map((ord) => {
        const meta = ORDER_STATUS_META[ord.status] ?? ORDER_STATUS_META.new;
        return (
          <div key={ord.id} className="card-axpet space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
                <span className="text-xs font-bold text-[#3D0F57]">
                  Cliente: {ord.tutor_name}
                </span>
                <span className="text-xs text-[#6E6A78]">
                  {formatDateTimeBR(ord.created_at)}
                </span>
              </div>
              <div className="text-right">
                <span className="font-display text-xl font-extrabold text-[#FF7A00]">
                  {formatCurrencyBRL(ord.total_amount)}
                </span>
                <p className="text-[11px] text-[#6E6A78]">
                  Líquido: {formatCurrencyBRL(ord.provider_amount)} • Pagto:{" "}
                  {ord.payment_status}
                </p>
              </div>
            </div>

            <ul className="space-y-1 rounded-2xl bg-[#FBF8FD] p-3 text-xs">
              {ord.items.map((it, i) => (
                <li key={i} className="flex justify-between">
                  <span>
                    {it.quantity}x {it.product_name}
                  </span>
                  <span className="font-bold">
                    {formatCurrencyBRL(it.unit_price * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#6E6A78]">
                {ord.delivery_method === "pickup"
                  ? "Retirada na loja"
                  : ord.delivery_method === "melhor_envio"
                  ? "Correios / Transportadora (Melhor Envio)"
                  : ord.delivery_method === "express_uber_99"
                  ? "Entrega Rápida Uber/99"
                  : "Entrega local"}
              </span>

              <div className="flex flex-wrap gap-2">
                {ord.status === "new" && (
                  <Button
                    type="button"
                    size="sm"
                    loading={busyId === ord.id}
                    onClick={() => changeStatus(ord, "preparing")}
                  >
                    <Package className="h-4 w-4" />
                    Separar pedido
                  </Button>
                )}
                {ord.status === "preparing" && (
                  <Button
                    type="button"
                    size="sm"
                    loading={busyId === ord.id}
                    onClick={() => changeStatus(ord, "ready_or_shipped")}
                  >
                    <Truck className="h-4 w-4" />
                    Enviar / Pronto p/ retirada
                  </Button>
                )}
                {ord.status === "ready_or_shipped" &&
                  (ord.payment_status === "paid" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      loading={busyId === ord.id}
                      onClick={() => changeStatus(ord, "delivered")}
                    >
                      <Check className="h-4 w-4" />
                      Marcar como entregue
                    </Button>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-[#FFB800]/20 px-3 py-1.5 text-[11px] font-bold text-[#8A4B00]">
                      Aguardando pagamento para entregar
                    </span>
                  ))}
                {["new", "preparing"].includes(ord.status) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    loading={busyId === ord.id}
                    onClick={() => changeStatus(ord, "cancelled")}
                    className="text-[#E5484D] hover:bg-[#E5484D]/10"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancelar
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

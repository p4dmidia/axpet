"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Package,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

interface HydratedCartItem {
  productId: string;
  name: string;
  unitPrice: number;
  originalPrice: number;
  stockQty: number;
  quantity: number;
  imageUrl: string | null;
  providerId: string;
  providerName: string;
  providerSlug: string;
  offersPickup: boolean;
  offersLocalDelivery: boolean;
  localDeliveryFee: number;
  freeShippingMinOrder?: number;
  offersExpressDelivery?: boolean;
  expressDeliveryFee?: number;
}

type DeliveryMethod =
  | "pickup"
  | "local_delivery"
  | "express_uber_99"
  | "melhor_envio";

interface MelhorEnvioOption {
  id: number;
  name: string;
  company: string;
  price: number;
  deliveryDays: number;
}

export function CartCheckoutView({
  isLoggedIn,
  initialPartnerCode = "",
  initialCpfCnpj = "",
}: {
  isLoggedIn: boolean;
  initialPartnerCode?: string;
  initialCpfCnpj?: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<HydratedCartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deliveryByProvider, setDeliveryByProvider] = useState<
    Record<string, DeliveryMethod>
  >({});
  const [melhorEnvioQuotes, setMelhorEnvioQuotes] = useState<
    Record<string, MelhorEnvioOption[]>
  >({});
  const [melhorEnvioSelected, setMelhorEnvioSelected] = useState<
    Record<string, MelhorEnvioOption>
  >({});
  const [quotingProvider, setQuotingProvider] = useState<string | null>(null);
  const [quoteErrorByProvider, setQuoteErrorByProvider] = useState<
    Record<string, string | null>
  >({});
  const [addressZip, setAddressZip] = useState("");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressNumber, setAddressNumber] = useState("");
  const [addressNeighborhood, setAddressNeighborhood] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [partnerCode, setPartnerCode] = useState(initialPartnerCode);
  const [buyerCpfCnpj, setBuyerCpfCnpj] = useState(initialCpfCnpj);
  const [useCashback, setUseCashback] = useState(true);
  const [usePoints, setUsePoints] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<
    "pix" | "credit_card" | "boleto"
  >("pix");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cart")
      .then((r) => r.json())
      .then((data) => {
        const list = (data.items as HydratedCartItem[]) ?? [];
        setItems(list);
        const defaults: Record<string, DeliveryMethod> = {};
        for (const it of list) {
          if (!defaults[it.providerId]) {
            defaults[it.providerId] = it.offersPickup
              ? "pickup"
              : it.offersLocalDelivery
              ? "local_delivery"
              : "express_uber_99";
          }
        }
        setDeliveryByProvider(defaults);
      })
      .finally(() => setLoading(false));
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      {
        providerId: string;
        providerName: string;
        providerSlug: string;
        offersPickup: boolean;
        offersLocalDelivery: boolean;
        localDeliveryFee: number;
        freeShippingMinOrder: number;
        offersExpressDelivery: boolean;
        expressDeliveryFee: number;
        items: HydratedCartItem[];
      }
    >();
    for (const item of items) {
      let g = map.get(item.providerId);
      if (!g) {
        g = {
          providerId: item.providerId,
          providerName: item.providerName,
          providerSlug: item.providerSlug,
          offersPickup: item.offersPickup,
          offersLocalDelivery: item.offersLocalDelivery,
          localDeliveryFee: item.localDeliveryFee,
          freeShippingMinOrder: Number(item.freeShippingMinOrder || 0),
          offersExpressDelivery: Boolean(item.offersExpressDelivery),
          expressDeliveryFee: Number(item.expressDeliveryFee || 0),
          items: [],
        };
        map.set(item.providerId, g);
      }
      g.items.push(item);
    }
    return Array.from(map.values());
  }, [items]);

  const needsAddress = grouped.some((g) => {
    const m = deliveryByProvider[g.providerId];
    return (
      m === "local_delivery" ||
      m === "express_uber_99" ||
      m === "melhor_envio"
    );
  });

  const subtotalAll = items.reduce(
    (acc, it) => acc + it.unitPrice * it.quantity,
    0
  );
  const deliveryAll = grouped.reduce((acc, g) => {
    const method = deliveryByProvider[g.providerId];
    const groupSub = g.items.reduce(
      (s, it) => s + it.unitPrice * it.quantity,
      0
    );
    if (method === "local_delivery") {
      if (g.freeShippingMinOrder > 0 && groupSub >= g.freeShippingMinOrder) {
        return acc;
      }
      return acc + g.localDeliveryFee;
    }
    if (method === "express_uber_99") {
      return acc + g.expressDeliveryFee;
    }
    if (method === "melhor_envio") {
      return acc + (melhorEnvioSelected[g.providerId]?.price ?? 0);
    }
    return acc;
  }, 0);
  const grandTotal = subtotalAll + deliveryAll;

  async function calculateMelhorEnvioForGroup(
    providerId: string,
    groupItems: HydratedCartItem[]
  ) {
    const cleanZip = addressZip.replace(/\D/g, "");
    if (cleanZip.length !== 8) {
      setQuoteErrorByProvider((prev) => ({
        ...prev,
        [providerId]: "Digite um CEP válido com 8 números para calcular.",
      }));
      return;
    }
    setQuotingProvider(providerId);
    setQuoteErrorByProvider((prev) => ({ ...prev, [providerId]: null }));
    try {
      const res = await fetch("/api/shipping/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId,
          toZip: cleanZip,
          items: groupItems.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteErrorByProvider((prev) => ({
          ...prev,
          [providerId]: data.error || "Não foi possível cotar o frete.",
        }));
        return;
      }
      const opts = (data.options as MelhorEnvioOption[]) ?? [];
      setMelhorEnvioQuotes((prev) => ({ ...prev, [providerId]: opts }));
      if (opts.length > 0) {
        setMelhorEnvioSelected((prev) => ({
          ...prev,
          [providerId]: opts[0],
        }));
      } else {
        setQuoteErrorByProvider((prev) => ({
          ...prev,
          [providerId]:
            "Nenhuma transportadora disponível para este CEP no momento.",
        }));
      }
    } catch {
      setQuoteErrorByProvider((prev) => ({
        ...prev,
        [providerId]: "Erro de conexão ao consultar o Melhor Envio.",
      }));
    } finally {
      setQuotingProvider(null);
    }
  }

  async function updateQty(productId: string, quantity: number) {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity, mode: "set" }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isLoggedIn) {
      router.push("/entrar?next=/carrinho");
      return;
    }

    const cleanCpf = buyerCpfCnpj.replace(/\D/g, "");
    if (cleanCpf.length !== 11 && cleanCpf.length !== 14) {
      setError(
        "Informe seu CPF (11 dígitos) ou CNPJ (14 dígitos) para gerar o pagamento."
      );
      return;
    }

    if (needsAddress && (!addressStreet.trim() || !addressNumber.trim())) {
      setError("Informe rua e número para a entrega.");
      return;
    }

    for (const g of grouped) {
      if (deliveryByProvider[g.providerId] === "melhor_envio") {
        if (addressZip.replace(/\D/g, "").length !== 8) {
          setError("Informe o CEP de entrega (8 dígitos) para o Melhor Envio.");
          return;
        }
        if (!melhorEnvioSelected[g.providerId]) {
          setError(
            `Clique em "Calcular frete" e escolha uma opção de envio para ${g.providerName}.`
          );
          return;
        }
      }
    }

    const melhorEnvioByProvider: Record<string, { serviceId: number }> = {};
    for (const [provId, opt] of Object.entries(melhorEnvioSelected)) {
      if (deliveryByProvider[provId] === "melhor_envio" && opt) {
        melhorEnvioByProvider[provId] = { serviceId: opt.id };
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryByProvider,
          melhorEnvioByProvider,
          deliveryAddress: needsAddress
            ? {
                zip: addressZip.trim() || undefined,
                street: addressStreet.trim(),
                number: addressNumber.trim(),
                neighborhood: addressNeighborhood.trim(),
                city: addressCity.trim(),
              }
            : undefined,
          paymentMethod,
          buyerCpfCnpj: cleanCpf,
          partnerCode: partnerCode.trim() || undefined,
          useCashback,
          usePoints,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível finalizar o pedido.");
        setSubmitting(false);
        return;
      }

      router.push(`/pagamento/${data.paymentId}`);
      router.refresh();
    } catch {
      setError("Erro de conexão ao finalizar compra.");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="card-axpet p-10 text-center text-sm font-bold text-[#5B1A7E]">
        Carregando seu carrinho...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="card-axpet p-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE6F7] text-[#FF7A00]">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h2 className="font-display mt-4 text-2xl font-extrabold text-[#5B1A7E]">
          Seu carrinho está vazio
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Explore rações, petiscos e brinquedos das empresas da AXPET.
        </p>
        <Link
          href="/loja"
          className="bg-brand-orange-gradient mt-5 inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
        >
          Explorar Loja Pet
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleCheckout} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-4 text-sm font-semibold text-[#E5484D]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {grouped.map((g) => (
          <section key={g.providerId} className="card-axpet space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-[#5B1A7E]/10 pb-3">
              <Link
                href={`/profissional/${g.providerSlug}`}
                className="font-display inline-flex items-center gap-2 text-lg font-extrabold text-[#5B1A7E] hover:text-[#FF7A00]"
              >
                <Store className="h-5 w-5 text-[#FF7A00]" />
                {g.providerName}
              </Link>
            </div>

            <div className="space-y-3">
              {g.items.map((it) => (
                <div
                  key={it.productId}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#EFE6F7]">
                      {it.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={it.imageUrl}
                          alt={it.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-[#5B1A7E]/50" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#5B1A7E]">
                        {it.name}
                      </p>
                      <p className="text-xs font-bold text-[#FF7A00]">
                        {formatCurrencyBRL(it.unitPrice)} cada
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-[#5B1A7E]/20 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(it.productId, it.quantity - 1)}
                        className="h-8 w-8 font-bold text-[#5B1A7E] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-7 text-center text-xs font-extrabold">
                        {it.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQty(
                            it.productId,
                            Math.min(it.stockQty, it.quantity + 1)
                          )
                        }
                        className="h-8 w-8 font-bold text-[#5B1A7E] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateQty(it.productId, 0)}
                      aria-label="Remover item"
                      className="text-[#E5484D] hover:opacity-75 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Opção de entrega da loja */}
            <div className="flex flex-wrap gap-2 border-t border-[#5B1A7E]/10 pt-3">
              {g.offersPickup && (
                <button
                  type="button"
                  onClick={() =>
                    setDeliveryByProvider((prev) => ({
                      ...prev,
                      [g.providerId]: "pickup",
                    }))
                  }
                  className={cn(
                    "rounded-full border-2 px-4 py-1.5 text-xs font-bold cursor-pointer",
                    deliveryByProvider[g.providerId] === "pickup"
                      ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                      : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                  )}
                >
                  Retirada na loja (Grátis)
                </button>
              )}
              {g.offersLocalDelivery && (() => {
                const groupSub = g.items.reduce(
                  (s, it) => s + it.unitPrice * it.quantity,
                  0
                );
                const qualifiesFree =
                  g.freeShippingMinOrder > 0 &&
                  groupSub >= g.freeShippingMinOrder;
                return (
                  <button
                    type="button"
                    onClick={() =>
                      setDeliveryByProvider((prev) => ({
                        ...prev,
                        [g.providerId]: "local_delivery",
                      }))
                    }
                    className={cn(
                      "rounded-full border-2 px-4 py-1.5 text-xs font-bold cursor-pointer",
                      deliveryByProvider[g.providerId] === "local_delivery"
                        ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                        : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                    )}
                  >
                    Entrega própria (
                    {qualifiesFree
                      ? "Frete Grátis!"
                      : formatCurrencyBRL(g.localDeliveryFee)}
                    )
                  </button>
                );
              })()}
              {g.offersExpressDelivery && (
                <button
                  type="button"
                  onClick={() =>
                    setDeliveryByProvider((prev) => ({
                      ...prev,
                      [g.providerId]: "express_uber_99",
                    }))
                  }
                  className={cn(
                    "rounded-full border-2 px-4 py-1.5 text-xs font-bold cursor-pointer",
                    deliveryByProvider[g.providerId] === "express_uber_99"
                      ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                      : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                  )}
                >
                  Entrega Rápida Uber/99 (
                  {formatCurrencyBRL(g.expressDeliveryFee)})
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setDeliveryByProvider((prev) => ({
                    ...prev,
                    [g.providerId]: "melhor_envio",
                  }))
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 text-xs font-bold cursor-pointer",
                  deliveryByProvider[g.providerId] === "melhor_envio"
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                )}
              >
                <Truck className="h-3.5 w-3.5 text-[#FF7A00]" />
                Correios / Transportadora (Melhor Envio)
              </button>
            </div>

            {deliveryByProvider[g.providerId] === "melhor_envio" && (
              <div className="space-y-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="Digite seu CEP (ex: 01310-100)"
                    value={addressZip}
                    onChange={(e) => setAddressZip(e.target.value)}
                    className="h-9 w-52 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    disabled={quotingProvider === g.providerId}
                    onClick={() =>
                      calculateMelhorEnvioForGroup(g.providerId, g.items)
                    }
                    className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                  >
                    {quotingProvider === g.providerId ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Cotando...
                      </>
                    ) : (
                      "Calcular frete"
                    )}
                  </button>
                </div>

                {quoteErrorByProvider[g.providerId] && (
                  <p className="text-xs font-semibold text-[#E5484D]">
                    {quoteErrorByProvider[g.providerId]}
                  </p>
                )}

                {(melhorEnvioQuotes[g.providerId] ?? []).length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(melhorEnvioQuotes[g.providerId] ?? []).map((opt) => {
                      const active =
                        melhorEnvioSelected[g.providerId]?.id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setMelhorEnvioSelected((prev) => ({
                              ...prev,
                              [g.providerId]: opt,
                            }))
                          }
                          className={cn(
                            "flex items-center justify-between rounded-xl border-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                            active
                              ? "border-[#FF7A00] bg-white text-[#5B1A7E]"
                              : "border-[#5B1A7E]/10 bg-white/70 text-[#6E6A78] hover:border-[#5B1A7E]/30"
                          )}
                        >
                          <div>
                            <p className="font-extrabold text-[#5B1A7E]">
                              {opt.company} — {opt.name}
                            </p>
                            <p className="text-[11px] text-[#6E6A78]">
                              Prazo estimado: {opt.deliveryDays} dia(s) útil(eis)
                            </p>
                          </div>
                          <span className="font-extrabold text-[#FF7A00]">
                            {formatCurrencyBRL(opt.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        ))}

        {needsAddress && (
          <section className="card-axpet space-y-3 p-5">
            <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
              Endereço para entrega
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="CEP (ex: 01310-100)"
                value={addressZip}
                onChange={(e) => setAddressZip(e.target.value)}
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Rua / Avenida *"
                value={addressStreet}
                onChange={(e) => setAddressStreet(e.target.value)}
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Número *"
                value={addressNumber}
                onChange={(e) => setAddressNumber(e.target.value)}
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Bairro"
                value={addressNeighborhood}
                onChange={(e) => setAddressNeighborhood(e.target.value)}
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Cidade"
                value={addressCity}
                onChange={(e) => setAddressCity(e.target.value)}
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm sm:col-span-2"
              />
            </div>
          </section>
        )}
      </div>

      {/* Resumo lateral */}
      <aside>
        <div className="card-axpet sticky top-20 space-y-4 p-6">
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            Resumo do pedido
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#6E6A78]">Subtotal</span>
              <span className="font-bold">{formatCurrencyBRL(subtotalAll)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6A78]">Entrega</span>
              <span className="font-bold">
                {deliveryAll > 0 ? formatCurrencyBRL(deliveryAll) : "Grátis"}
              </span>
            </div>
            <hr className="border-[#5B1A7E]/10" />
            <div className="flex items-center justify-between text-base">
              <span className="font-bold text-[#5B1A7E]">Total</span>
              <span className="font-display text-2xl font-extrabold text-[#FF7A00]">
                {formatCurrencyBRL(grandTotal)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 rounded-2xl bg-[#FBF8FD] p-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={useCashback}
                onChange={(e) => setUseCashback(e.target.checked)}
                className="h-4 w-4 accent-[#22A861]"
              />
              Usar saldo de Cashback disponível na loja
            </label>
            <label className="flex cursor-pointer items-center gap-2 font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={usePoints}
                onChange={(e) => setUsePoints(e.target.checked)}
                className="h-4 w-4 accent-[#5B1A7E]"
              />
              Resgatar Pontos acumulados na loja
            </label>
            <p className="text-[11px] text-[#6E6A78]">
              Desconto do Clube AXPet (se ativo) é aplicado automaticamente!
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              CPF ou CNPJ do pagador *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={buyerCpfCnpj}
              onChange={(e) => setBuyerCpfCnpj(e.target.value)}
              placeholder="Somente números (ex.: 12345678901)"
              maxLength={18}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-semibold text-[#5B1A7E] placeholder:font-normal focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-[#6E6A78]">
              Obrigatório pelo gateway de pagamento (fica salvo no seu perfil).
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Cupom / Código de Parceiro (opcional)
            </label>
            <input
              type="text"
              value={partnerCode}
              onChange={(e) =>
                setPartnerCode(
                  e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "")
                )
              }
              placeholder="Ex.: LUCAS2026"
              maxLength={24}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-xs font-bold uppercase text-[#5B1A7E] placeholder:font-normal focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("pix")}
              className={cn(
                "h-10 rounded-full border-2 text-xs font-bold cursor-pointer",
                paymentMethod === "pix"
                  ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                  : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
              )}
            >
              PIX
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("credit_card")}
              className={cn(
                "h-10 rounded-full border-2 text-xs font-bold cursor-pointer",
                paymentMethod === "credit_card"
                  ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                  : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
              )}
            >
              Cartão
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("boleto")}
              className={cn(
                "h-10 rounded-full border-2 text-xs font-bold cursor-pointer",
                paymentMethod === "boleto"
                  ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                  : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
              )}
            >
              Boleto
            </button>
          </div>

          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            {isLoggedIn ? "Finalizar compra" : "Entrar para finalizar"}
          </Button>
        </div>
      </aside>
    </form>
  );
}

import { getRuntimeEnv } from "@/lib/env";

export interface MelhorEnvioQuoteOption {
  id: number;
  name: string;
  company: string;
  price: number;
  deliveryDays: number;
}

export function isMelhorEnvioConfigured(): boolean {
  const token = getRuntimeEnv("MELHOR_ENVIO_TOKEN");
  return Boolean(token && token.trim().length > 20);
}

function getMelhorEnvioBaseUrl(): string {
  return getRuntimeEnv("MELHOR_ENVIO_ENV") === "sandbox"
    ? "https://sandbox.melhorenvio.com.br"
    : "https://melhorenvio.com.br";
}

export function normalizeCep(cep: string | null | undefined): string {
  return (cep ?? "").replace(/\D/g, "").slice(0, 8);
}

interface MelhorEnvioRawService {
  id: number;
  name: string;
  price?: string | number;
  custom_price?: string | number;
  delivery_time?: number;
  custom_delivery_time?: number;
  error?: string;
  company?: {
    name?: string;
  };
}

export async function calculateMelhorEnvioQuotes({
  fromPostalCode,
  toPostalCode,
  items,
}: {
  fromPostalCode: string;
  toPostalCode: string;
  items: {
    id: string;
    quantity: number;
    insuranceValue: number;
    weightKg?: number;
    widthCm?: number;
    heightCm?: number;
    lengthCm?: number;
  }[];
}): Promise<MelhorEnvioQuoteOption[]> {
  const token = getRuntimeEnv("MELHOR_ENVIO_TOKEN");
  if (!token) {
    throw new Error("MELHOR_ENVIO_TOKEN não configurado.");
  }

  const fromZip = normalizeCep(fromPostalCode);
  const toZip = normalizeCep(toPostalCode);
  if (fromZip.length !== 8 || toZip.length !== 8) {
    throw new Error("Informe um CEP válido com 8 dígitos.");
  }

  const products = items.map((it) => ({
    id: it.id,
    width: it.widthCm ?? 20,
    height: it.heightCm ?? 15,
    length: it.lengthCm ?? 25,
    weight: it.weightKg ?? 1.0,
    insurance_value: Math.max(1, Number(it.insuranceValue.toFixed(2))),
    quantity: Math.max(1, it.quantity),
  }));

  const res = await fetch(
    `${getMelhorEnvioBaseUrl()}/api/v2/me/shipment/calculate`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "AXPET (admin@axpet.com.br)",
      },
      body: JSON.stringify({
        from: { postal_code: fromZip },
        to: { postal_code: toZip },
        products,
        options: {
          receipt: false,
          own_hand: false,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Erro ao cotar frete no Melhor Envio (HTTP ${res.status}): ${errText.slice(0, 160)}`
    );
  }

  const raw = (await res.json()) as MelhorEnvioRawService[];
  if (!Array.isArray(raw)) {
    return [];
  }

  const options: MelhorEnvioQuoteOption[] = [];
  for (const svc of raw) {
    if (svc.error) continue;
    const price = Number(svc.custom_price ?? svc.price ?? 0);
    if (!Number.isFinite(price) || price <= 0) continue;
    options.push({
      id: svc.id,
      name: svc.name,
      company: svc.company?.name ?? "Transportadora",
      price: Number(price.toFixed(2)),
      deliveryDays: Number(svc.custom_delivery_time ?? svc.delivery_time ?? 5),
    });
  }

  options.sort((a, b) => a.price - b.price);
  return options;
}

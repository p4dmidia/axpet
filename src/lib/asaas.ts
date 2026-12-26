import { getRuntimeEnv } from "@/lib/env";

export function isAsaasConfigured(): boolean {
  const apiKey = getRuntimeEnv("ASAAS_API_KEY");
  return Boolean(apiKey && apiKey.trim().length > 10);
}

function getAsaasBaseUrl(): string {
  return getRuntimeEnv("ASAAS_ENV") === "production"
    ? "https://api.asaas.com/v3"
    : "https://sandbox.asaas.com/api/v3";
}

async function asaasFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const apiKey = getRuntimeEnv("ASAAS_API_KEY");
  if (!apiKey) {
    throw new Error("ASAAS_API_KEY não configurada.");
  }

  const res = await fetch(`${getAsaasBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "AXPET/1.0 (https://axpet.com.br)",
      access_token: apiKey,
      ...(init?.headers ?? {}),
    },
  });

  const data = await res.json();
  if (!res.ok) {
    const msg =
      data?.errors?.[0]?.description ||
      data?.message ||
      `Erro Asaas HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export async function ensureAsaasCustomer({
  name,
  email,
  cpfCnpj,
}: {
  name: string;
  email: string;
  cpfCnpj?: string;
}): Promise<string> {
  const cleanDoc = (cpfCnpj ?? "").replace(/\D/g, "");
  const validDoc =
    cleanDoc.length === 11 || cleanDoc.length === 14 ? cleanDoc : undefined;

  const search = await asaasFetch<{ data?: { id: string; cpfCnpj?: string | null }[] }>(
    `/customers?email=${encodeURIComponent(email)}`
  );
  if (search.data && search.data.length > 0) {
    const existing = search.data[0];
    if (validDoc && !existing.cpfCnpj) {
      try {
        await asaasFetch(`/customers/${existing.id}`, {
          method: "PUT",
          body: JSON.stringify({ cpfCnpj: validDoc }),
        });
      } catch {
        // segue mesmo se o update falhar
      }
    }
    return existing.id;
  }

  const created = await asaasFetch<{ id: string }>("/customers", {
    method: "POST",
    body: JSON.stringify({
      name: name || "Cliente AXPET",
      email,
      ...(validDoc ? { cpfCnpj: validDoc } : {}),
    }),
  });
  return created.id;
}

export async function createAsaasCharge({
  customerId,
  billingType,
  value,
  description,
  externalReference,
  providerWalletId,
  providerNetValue,
}: {
  customerId: string;
  billingType: "PIX" | "CREDIT_CARD" | "BOLETO";
  value: number;
  description: string;
  externalReference: string;
  providerWalletId?: string | null;
  providerNetValue?: number;
}) {
  const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const split =
    providerWalletId && providerNetValue && providerNetValue > 0
      ? [
          {
            walletId: providerWalletId,
            fixedValue: Number(providerNetValue.toFixed(2)),
          },
        ]
      : undefined;

  const charge = await asaasFetch<{
    id: string;
    invoiceUrl?: string;
    status: string;
  }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      customer: customerId,
      billingType,
      value: Number(value.toFixed(2)),
      dueDate,
      description,
      externalReference,
      ...(split ? { split } : {}),
    }),
  });

  let pixQrCode: string | null = null;
  let pixCopyPaste: string | null = null;

  if (billingType === "PIX") {
    try {
      const qr = await asaasFetch<{
        encodedImage?: string;
        payload?: string;
      }>(`/payments/${charge.id}/pixQrCode`);
      pixQrCode = qr.encodedImage
        ? `data:image/png;base64,${qr.encodedImage}`
        : null;
      pixCopyPaste = qr.payload ?? null;
    } catch {
      // QR Code opcional se sandbox não retornar
    }
  }

  return {
    gatewayPaymentId: charge.id,
    invoiceUrl: charge.invoiceUrl ?? null,
    pixQrCode,
    pixCopyPaste,
  };
}

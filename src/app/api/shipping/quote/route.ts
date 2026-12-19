import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  calculateMelhorEnvioQuotes,
  isMelhorEnvioConfigured,
  normalizeCep,
} from "@/lib/melhor-envio";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const quoteSchema = z.object({
  providerId: z.string().uuid(),
  toZip: z.string().min(8).max(12),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const allowed = await checkRateLimit({
      bucket: `shipping:ip:${ip}`,
      maxHits: 30,
      windowSeconds: 600,
    });
    if (!allowed) {
      return NextResponse.json(
        {
          error:
            "Muitas cotações de frete em sequência. Aguarde alguns minutos e tente novamente.",
        },
        { status: 429 }
      );
    }

    if (!isMelhorEnvioConfigured()) {
      return NextResponse.json(
        { error: "Cotação via Melhor Envio não está configurada." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = quoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Informe um CEP válido para calcular o frete." },
        { status: 400 }
      );
    }

    const toZip = normalizeCep(parsed.data.toZip);
    if (toZip.length !== 8) {
      return NextResponse.json(
        { error: "CEP de destino inválido. Digite os 8 números." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const [{ data: provider }, { data: products }] = await Promise.all([
      supabase
        .from("providers")
        .select("id, business_name, address_zip")
        .eq("id", parsed.data.providerId)
        .maybeSingle(),
      supabase
        .from("products")
        .select("id, price, promo_price, is_cachiblack, cachiblack_price")
        .in(
          "id",
          parsed.data.items.map((i) => i.productId)
        ),
    ]);

    if (!provider) {
      return NextResponse.json(
        { error: "Loja não encontrada." },
        { status: 404 }
      );
    }

    const fromZip = normalizeCep(provider.address_zip) || "01310100";
    const priceMap = new Map(
      (products ?? []).map((p) => {
        const unit =
          p.is_cachiblack &&
          p.cachiblack_price !== null &&
          Number(p.cachiblack_price) < Number(p.price)
            ? Number(p.cachiblack_price)
            : p.promo_price !== null && Number(p.promo_price) < Number(p.price)
            ? Number(p.promo_price)
            : Number(p.price);
        return [p.id as string, unit];
      })
    );

    const options = await calculateMelhorEnvioQuotes({
      fromPostalCode: fromZip,
      toPostalCode: toZip,
      items: parsed.data.items.map((i) => ({
        id: i.productId,
        quantity: i.quantity,
        insuranceValue: priceMap.get(i.productId) ?? 50,
      })),
    });

    return NextResponse.json({
      fromZip,
      toZip,
      usedFallbackOrigin: !normalizeCep(provider.address_zip),
      options,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Erro ao calcular frete.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

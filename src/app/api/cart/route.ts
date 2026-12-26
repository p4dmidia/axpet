import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const CART_COOKIE = "axpet_cart_v1";

interface CartEntry {
  productId: string;
  quantity: number;
}

async function readCartCookie(): Promise<CartEntry[]> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) =>
        i &&
        typeof i.productId === "string" &&
        typeof i.quantity === "number" &&
        i.quantity > 0
    );
  } catch {
    return [];
  }
}

async function hydrateCart(entries: CartEntry[]) {
  if (entries.length === 0) return [];
  const supabase = await createClient();
  const ids = entries.map((e) => e.productId);

  const { data: products } = await supabase
    .from("products")
    .select(
      "id, provider_id, name, price, promo_price, is_cachiblack, cachiblack_price, stock_qty, image_urls, is_active, providers(id, business_name, slug, approval_status, offers_pickup, offers_local_delivery, local_delivery_fee, free_shipping_min_order, offers_express_delivery, express_delivery_fee)"
    )
    .in("id", ids)
    .eq("is_active", true);

  const qtyMap = new Map(entries.map((e) => [e.productId, e.quantity]));

  return (products ?? [])
    .filter((p) => {
      const prov = p.providers as unknown as {
        approval_status?: string;
      } | null;
      return prov?.approval_status === "approved";
    })
    .map((p) => {
    const prov = p.providers as unknown as {
      id: string;
      business_name: string;
      slug: string;
      offers_pickup: boolean;
      offers_local_delivery: boolean;
      local_delivery_fee: number;
      free_shipping_min_order?: number;
      offers_express_delivery?: boolean;
      express_delivery_fee?: number;
    } | null;

    const unitPrice =
      p.is_cachiblack &&
      p.cachiblack_price !== null &&
      Number(p.cachiblack_price) < Number(p.price)
        ? Number(p.cachiblack_price)
        : p.promo_price !== null && Number(p.promo_price) < Number(p.price)
        ? Number(p.promo_price)
        : Number(p.price);

    return {
      productId: p.id,
      name: p.name,
      unitPrice,
      originalPrice: Number(p.price),
      stockQty: p.stock_qty,
      quantity: Math.min(qtyMap.get(p.id) ?? 1, Math.max(1, p.stock_qty)),
      imageUrl: p.image_urls?.[0] ?? null,
      providerId: p.provider_id,
      providerName: prov?.business_name ?? "Loja",
      providerSlug: prov?.slug ?? "",
      offersPickup: prov?.offers_pickup ?? true,
      offersLocalDelivery: prov?.offers_local_delivery ?? false,
      localDeliveryFee: Number(prov?.local_delivery_fee ?? 0),
      freeShippingMinOrder: Number(prov?.free_shipping_min_order ?? 0),
      offersExpressDelivery: Boolean(prov?.offers_express_delivery ?? false),
      expressDeliveryFee: Number(prov?.express_delivery_fee ?? 0),
    };
  });
}

export async function GET() {
  const entries = await readCartCookie();
  const items = await hydrateCart(entries);
  return NextResponse.json({ items });
}

const mutateSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(0).max(99),
  mode: z.enum(["add", "set"]).optional().default("add"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = mutateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
    }

    const { productId, quantity, mode } = parsed.data;
    const entries = await readCartCookie();
    const idx = entries.findIndex((e) => e.productId === productId);

    if (quantity === 0) {
      if (idx !== -1) entries.splice(idx, 1);
    } else if (idx === -1) {
      entries.push({ productId, quantity });
    } else {
      entries[idx].quantity =
        mode === "add" ? entries[idx].quantity + quantity : quantity;
    }

    const items = await hydrateCart(entries);
    const res = NextResponse.json({ items });
    res.cookies.set(CART_COOKIE, JSON.stringify(entries), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Erro ao atualizar carrinho." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ items: [] });
  res.cookies.set(CART_COOKIE, "[]", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

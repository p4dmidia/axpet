import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const signalSchema = z.object({
  action: z.enum(["like", "save", "comment", "follow", "view"]),
  authorKind: z.enum(["pet", "provider"]),
  targetId: z.string().uuid(),
  petSpecies: z.string().max(40).optional().nullable(),
  petBreed: z.string().max(80).optional().nullable(),
  providerCity: z.string().max(80).optional().nullable(),
});

const ACTION_WEIGHTS: Record<string, number> = {
  view: 0.5,
  like: 2,
  comment: 3,
  save: 3.5,
  follow: 5,
};

function norm(val?: string | null): string {
  return (val ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const allowed = await checkRateLimit({
      bucket: `signal:ip:${ip}`,
      maxHits: 60,
      windowSeconds: 600,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Muitas interações em pouco tempo. Aguarde alguns minutos." },
        { status: 429 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: true });
    }

    const body = await request.json();
    const parsed = signalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const { action, authorKind, targetId, petSpecies, petBreed, providerCity } =
      parsed.data;
    const delta = ACTION_WEIGHTS[action] ?? 1;

    const pairs: Array<{
      kind: "species" | "breed" | "author" | "city";
      value: string;
    }> = [{ kind: "author", value: `${authorKind}:${targetId}` }];

    const sp = norm(petSpecies);
    const br = norm(petBreed);
    const ct = norm(providerCity);
    if (sp) pairs.push({ kind: "species", value: sp });
    if (br) pairs.push({ kind: "breed", value: br });
    if (ct) pairs.push({ kind: "city", value: ct });

    for (const pair of pairs) {
      const { data: existing } = await supabase
        .from("user_interest_signals")
        .select("id, weight")
        .eq("user_id", user.id)
        .eq("signal_kind", pair.kind)
        .eq("signal_value", pair.value)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("user_interest_signals")
          .update({
            weight: Math.min(100, Number(existing.weight || 0) + delta),
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else {
        await supabase.from("user_interest_signals").insert({
          user_id: user.id,
          signal_kind: pair.kind,
          signal_value: pair.value,
          weight: delta,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

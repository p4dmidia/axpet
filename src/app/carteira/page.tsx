import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  WalletClient,
  type WalletStoreBalance,
  type WalletTxItem,
} from "@/components/loyalty/WalletClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Minha Carteira e Clube AXPet — AXPET",
};

export default async function MinhaCarteiraPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar?next=/carteira");
  }

  const [
    { data: settings },
    { data: membership },
    { data: walletsData },
    { data: txData },
  ] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("club_enabled, club_monthly_price, loyalty_point_value_brl")
      .eq("id", 1)
      .maybeSingle(),
    supabase
      .from("club_memberships")
      .select("status, expires_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("loyalty_wallets")
      .select("id, provider_id, points_balance, cashback_balance, providers(business_name, slug)")
      .eq("tutor_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("loyalty_transactions")
      .select("id, kind, points_delta, cashback_delta, description, created_at, providers(business_name)")
      .eq("tutor_id", user.id)
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const wallets: WalletStoreBalance[] = (walletsData ?? []).map((w) => {
    const prov = w.providers as unknown as {
      business_name?: string;
      slug?: string;
    } | null;
    return {
      id: w.id as string,
      provider_id: w.provider_id as string,
      provider_name: prov?.business_name ?? "Loja AXPET",
      provider_slug: prov?.slug ?? "",
      points_balance: Number(w.points_balance || 0),
      cashback_balance: Number(w.cashback_balance || 0),
    };
  });

  const transactions: WalletTxItem[] = (txData ?? []).map((t) => {
    const prov = t.providers as unknown as { business_name?: string } | null;
    return {
      id: t.id as string,
      provider_name: prov?.business_name ?? "Loja AXPET",
      kind: t.kind as WalletTxItem["kind"],
      points_delta: Number(t.points_delta || 0),
      cashback_delta: Number(t.cashback_delta || 0),
      description: (t.description as string) || "",
      created_at: t.created_at as string,
    };
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Minha Carteira &amp; Clube AXPet
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Acompanhe seu Clube de Descontos, pontos acumulados e saldo de
          cashback por loja.
        </p>
      </div>

      <WalletClient
        clubEnabled={Boolean(settings?.club_enabled ?? true)}
        clubMonthlyPrice={Number(settings?.club_monthly_price ?? 19.9)}
        clubStatus={
          (membership?.status as
            | "pending_payment"
            | "active"
            | "cancelled"
            | "expired") ?? "none"
        }
        clubExpiresAt={(membership?.expires_at as string | null) ?? null}
        pointValueBrl={Number(settings?.loyalty_point_value_brl ?? 0.05)}
        wallets={wallets}
        transactions={transactions}
      />
    </div>
  );
}

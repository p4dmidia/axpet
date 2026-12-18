import { cache } from "react";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface FullProvider {
  id: string;
  user_id: string;
  type: "professional" | "company";
  business_name: string;
  slug: string;
  document_type: string;
  document_number: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  gallery_urls: string[];
  phone: string | null;
  whatsapp: string | null;
  address_zip: string | null;
  address_street: string | null;
  address_number: string | null;
  address_complement: string | null;
  address_neighborhood: string | null;
  address_city: string | null;
  address_state: string | null;
  serves_at_home: boolean;
  offers_local_delivery: boolean;
  local_delivery_fee: number;
  free_shipping_min_order?: number;
  offers_express_delivery?: boolean;
  express_delivery_fee?: number;
  offers_pickup: boolean;
  loyalty_mode?: "none" | "points" | "cashback" | "both";
  cashback_percent?: number;
  points_per_brl?: number;
  club_discount_percent?: number;
  approval_status: "pending" | "approved" | "rejected" | "suspended";
  rejection_reason: string | null;
  rating_avg: number;
  rating_count: number;
}

export const requireProviderContext = cache(async () => {
  const user = await getCurrentUserContext();
  if (!user) {
    redirect("/entrar?next=/painel");
  }

  const supabase = await createClient();
  const { data: provider } = await supabase
    .from("providers")
    .select("*")
    .eq("user_id", user.userId)
    .maybeSingle();

  if (!provider) {
    redirect("/ativar-profissional");
  }

  return {
    user,
    provider: provider as FullProvider,
  };
});

export const DAY_NAMES = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

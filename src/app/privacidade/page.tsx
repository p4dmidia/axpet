import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Política de Privacidade — AXPET",
};

export default async function PrivacidadePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("platform_settings")
    .select("platform_name, privacy_policy, updated_at")
    .eq("id", 1)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="card-axpet space-y-4 p-6 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Política de Privacidade
        </h1>
        <p className="text-xs font-bold text-[#6E6A78]">
          {data?.platform_name ?? "AXPET"}
        </p>
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#2B2B33]">
          {data?.privacy_policy || "Política de Privacidade da plataforma AXPET."}
        </div>
      </div>
    </div>
  );
}

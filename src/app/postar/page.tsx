import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getUserGuardianPetIds } from "@/lib/pet-guardians";
import {
  CreatePostForm,
  type AuthorPetOption,
  type AuthorProviderOption,
} from "@/components/social/CreatePostForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Nova Publicação — AXPET",
};

export default async function PostarPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { tipo } = await searchParams;
  const user = await getCurrentUserContext();
  if (!user) {
    redirect("/entrar?next=/postar");
  }

  const supabase = await createClient();
  const [{ allIds }, settingsRes] = await Promise.all([
    getUserGuardianPetIds(user.userId),
    supabase
      .from("platform_settings")
      .select("story_duration_hours")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  const petsRes =
    allIds.length > 0
      ? await supabase
          .from("pets")
          .select("id, name")
          .in("id", allIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  let providerOption: AuthorProviderOption | null = null;
  if (user.provider) {
    const [srvsRes, prodsRes] = await Promise.all([
      supabase
        .from("services")
        .select("id, name")
        .eq("provider_id", user.provider.id)
        .eq("is_active", true),
      supabase
        .from("products")
        .select("id, name")
        .eq("provider_id", user.provider.id)
        .eq("is_active", true),
    ]);
    providerOption = {
      id: user.provider.id,
      business_name: user.provider.business_name,
      services: srvsRes.data ?? [],
      products: prodsRes.data ?? [],
    };
  }

  const initialKind =
    tipo === "story" || tipo === "reel" ? tipo : "feed";

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Nova Publicação
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Compartilhe momentos fofos no Feed, nos Stories ou nos Reels da AXPET.
        </p>
      </div>

      <CreatePostForm
        userId={user.userId}
        pets={(petsRes.data as AuthorPetOption[] | null) ?? []}
        provider={providerOption}
        storyDurationHours={Number(settingsRes.data?.story_duration_hours ?? 24)}
        initialKind={initialKind}
      />
    </div>
  );
}

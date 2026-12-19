import Link from "next/link";
import { Film, Plus } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StoriesBar, type StoryItem } from "@/components/social/StoriesBar";
import {
  FeedClient,
  type FeedNativeAdItem,
  type FeedPostItem,
} from "@/components/social/FeedClient";
import {
  scorePostForUser,
  type InterestSignalRow,
  type UserTasteProfile,
} from "@/lib/feed-ranking";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Feed Pet — AXPET",
};

function norm(val?: string | null): string {
  return (val ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default async function FeedPage() {
  const user = await getCurrentUserContext();
  const supabase = await createClient();

  const [
    storiesRes,
    postsRes,
    likesRes,
    savesRes,
    followsRes,
    myPetsRes,
    signalsRes,
    adPlacementRes,
    feedAdsRes,
  ] = await Promise.all([
    supabase
      .from("stories")
      .select(
        "id, media_url, media_type, caption, created_at, pets(id, name, avatar_url), providers(id, business_name, slug, logo_url)"
      )
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("posts")
      .select(
        "id, post_type, caption, media_urls, media_type, likes_count, comments_count, created_at, pets(id, name, avatar_url, species, breed), providers(id, business_name, slug, logo_url, address_city), post_tags(services(id, provider_id, name), products(id, name))"
      )
      .in("post_type", ["feed", "reel"])
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(45),
    user
      ? supabase.from("post_likes").select("post_id").eq("user_id", user.userId)
      : Promise.resolve({ data: [] }),
    user
      ? supabase.from("post_saves").select("post_id").eq("user_id", user.userId)
      : Promise.resolve({ data: [] }),
    user
      ? supabase
          .from("follows")
          .select("target_type, target_id")
          .eq("follower_user_id", user.userId)
      : Promise.resolve({ data: [] }),
    user
      ? supabase
          .from("pets")
          .select("species, breed")
          .eq("tutor_id", user.userId)
      : Promise.resolve({ data: [] }),
    user
      ? supabase
          .from("user_interest_signals")
          .select("signal_kind, signal_value, weight")
          .eq("user_id", user.userId)
          .order("weight", { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [] }),
    supabase
      .from("ad_placements")
      .select("frequency_every, is_active")
      .eq("slug", "feed_native")
      .maybeSingle(),
    supabase
      .from("ad_campaigns")
      .select(
        "id, title, headline, target_type, target_id, target_species, target_city, impressions_count, providers(business_name, slug, logo_url, address_city, address_state, approval_status)"
      )
      .eq("placement_slug", "feed_native")
      .eq("status", "active")
      .gte("ends_at", new Date().toISOString())
      .order("impressions_count", { ascending: true })
      .limit(6),
  ]);

  const likedSet = new Set((likesRes.data ?? []).map((r) => r.post_id));
  const savedSet = new Set((savesRes.data ?? []).map((r) => r.post_id));
  const followSet = new Set(
    (followsRes.data ?? []).map((r) => `${r.target_type}:${r.target_id}`)
  );

  const stories: StoryItem[] = (storiesRes.data ?? []).map((row) => {
    const pet = row.pets as unknown as {
      id: string;
      name: string;
      avatar_url: string | null;
    } | null;
    const prov = row.providers as unknown as {
      id: string;
      business_name: string;
      slug: string;
      logo_url: string | null;
    } | null;

    return {
      id: row.id,
      authorName: pet?.name ?? prov?.business_name ?? "AXPET",
      authorHref: pet
        ? `/pet/${pet.id}`
        : prov
        ? `/profissional/${prov.slug}`
        : "/feed",
      authorAvatar: pet?.avatar_url ?? prov?.logo_url ?? null,
      authorKind: pet ? "pet" : "provider",
      mediaUrl: row.media_url,
      mediaType: (row.media_type as "image" | "video") || "image",
      caption: row.caption,
      createdAt: row.created_at,
    };
  });

  const rawPosts: FeedPostItem[] = (postsRes.data ?? []).map((row) => {
    const pet = row.pets as unknown as {
      id: string;
      name: string;
      avatar_url: string | null;
      species?: string | null;
      breed?: string | null;
    } | null;
    const prov = row.providers as unknown as {
      id: string;
      business_name: string;
      slug: string;
      logo_url: string | null;
      address_city?: string | null;
    } | null;
    const tags =
      (row.post_tags as unknown as {
        services: { id: string; provider_id: string; name: string } | null;
        products: { id: string; name: string } | null;
      }[]) ?? [];

    const authorKind = pet ? "pet" : "provider";
    const targetId = pet?.id ?? prov?.id ?? "";

    return {
      id: row.id,
      postType: (row.post_type as "feed" | "reel") || "feed",
      authorKind,
      targetId,
      authorName: pet?.name ?? prov?.business_name ?? "AXPET",
      authorHref: pet
        ? `/pet/${pet.id}`
        : prov
        ? `/profissional/${prov.slug}`
        : "/feed",
      authorAvatar: pet?.avatar_url ?? prov?.logo_url ?? null,
      petSpecies: pet?.species ?? null,
      petBreed: pet?.breed ?? null,
      providerCity: prov?.address_city ?? null,
      caption: row.caption,
      mediaUrl: row.media_urls?.[0] ?? "",
      mediaType: (row.media_type as "image" | "video") || "image",
      likesCount: row.likes_count ?? 0,
      commentsCount: row.comments_count ?? 0,
      likedByMe: likedSet.has(row.id),
      savedByMe: savedSet.has(row.id),
      followedByMe: followSet.has(`${authorKind}:${targetId}`),
      createdAt: row.created_at,
      taggedServices: tags
        .map((t) => t.services)
        .filter(
          (s): s is { id: string; provider_id: string; name: string } =>
            Boolean(s)
        )
        .map((s) => ({ id: s.id, providerId: s.provider_id, name: s.name })),
      taggedProducts: tags
        .map((t) => t.products)
        .filter((p): p is { id: string; name: string } => Boolean(p)),
    };
  });

  // Perfil de gostos do usuário (pets próprios + perfis seguidos + sinais salvos no banco)
  const followedSpecies = new Set<string>();
  const followedBreeds = new Set<string>();
  const followedCities = new Set<string>();
  for (const p of rawPosts) {
    if (!p.followedByMe) continue;
    if (p.petSpecies) followedSpecies.add(norm(p.petSpecies));
    if (p.petBreed) followedBreeds.add(norm(p.petBreed));
    if (p.providerCity) followedCities.add(norm(p.providerCity));
  }

  const taste: UserTasteProfile = {
    ownPetSpecies: (myPetsRes.data ?? [])
      .map((p) => norm(p.species))
      .filter(Boolean),
    ownPetBreeds: (myPetsRes.data ?? [])
      .map((p) => norm(p.breed))
      .filter(Boolean),
    followedSpecies: Array.from(followedSpecies),
    followedBreeds: Array.from(followedBreeds),
    followedCities: Array.from(followedCities),
    signals: ((signalsRes.data ?? []) as InterestSignalRow[]).map((s) => ({
      ...s,
      weight: Number(s.weight || 0),
    })),
  };

  // Aba "Para seu Pet" (For You): ranqueia por interesse, seguidos, perfis parecidos e engajamento
  const rankedPosts: FeedPostItem[] = rawPosts
    .map((p) => {
      const { score, reason } = scorePostForUser(p, taste);
      return {
        ...p,
        recommendationScore: score,
        recommendationReason: reason,
      };
    })
    .sort((a, b) => (b.recommendationScore ?? 0) - (a.recommendationScore ?? 0));

  // Anúncios nativos do Feed (prioriza espécie do pet do usuário + rotação justa)
  const feedAdFrequency = Math.max(
    1,
    Number(adPlacementRes.data?.frequency_every ?? 7)
  );
  const feedAdsEnabled = adPlacementRes.data?.is_active !== false;
  const nativeAds: FeedNativeAdItem[] = feedAdsEnabled
    ? (feedAdsRes.data ?? [])
        .filter((row) => {
          const prov = row.providers as unknown as {
            approval_status?: string;
          } | null;
          return prov?.approval_status === "approved";
        })
        .sort((a, b) => {
          const aMatch =
            a.target_species !== "all" &&
            taste.ownPetSpecies.includes(norm(a.target_species as string))
              ? 1
              : 0;
          const bMatch =
            b.target_species !== "all" &&
            taste.ownPetSpecies.includes(norm(b.target_species as string))
              ? 1
              : 0;
          if (bMatch !== aMatch) return bMatch - aMatch;
          return (
            Number(a.impressions_count || 0) - Number(b.impressions_count || 0)
          );
        })
        .map((row) => {
          const prov = row.providers as unknown as {
            business_name: string;
            slug: string;
            logo_url: string | null;
            address_city: string | null;
            address_state: string | null;
          };
          return {
            campaignId: row.id as string,
            providerName: prov.business_name,
            providerLogo: prov.logo_url,
            headline:
              (row.headline as string) ||
              `Conheça ${prov.business_name} na AXPET!`,
            cityLabel: [prov.address_city, prov.address_state]
              .filter(Boolean)
              .join("/"),
            href:
              row.target_type === "product" && row.target_id
                ? `/loja/produto/${row.target_id}`
                : `/profissional/${prov.slug}`,
          };
        })
    : [];

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Feed Pet
        </h1>
        <div className="flex items-center gap-2">
          <Link
            href="/reels"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
          >
            <Film className="h-4 w-4" />
            Reels
          </Link>
          <Link
            href="/postar"
            className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Publicar
          </Link>
        </div>
      </div>

      <StoriesBar stories={stories} showAddButton />
      <FeedClient
        currentUserId={user?.userId ?? null}
        initialPosts={rankedPosts}
        nativeAds={nativeAds}
        adFrequencyEvery={feedAdFrequency}
      />
    </div>
  );
}

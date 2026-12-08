import Link from "next/link";
import { Film, Plus } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StoriesBar, type StoryItem } from "@/components/social/StoriesBar";
import { FeedClient, type FeedPostItem } from "@/components/social/FeedClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Feed Pet — AXPET",
};

export default async function FeedPage() {
  const user = await getCurrentUserContext();
  const supabase = await createClient();

  const [storiesRes, postsRes, likesRes, savesRes, followsRes] =
    await Promise.all([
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
          "id, caption, media_urls, media_type, likes_count, comments_count, created_at, pets(id, name, avatar_url), providers(id, business_name, slug, logo_url), post_tags(services(id, provider_id, name), products(id, name))"
        )
        .eq("post_type", "feed")
        .eq("is_hidden", false)
        .order("created_at", { ascending: false })
        .limit(20),
      user
        ? supabase
            .from("post_likes")
            .select("post_id")
            .eq("user_id", user.userId)
        : Promise.resolve({ data: [] }),
      user
        ? supabase
            .from("post_saves")
            .select("post_id")
            .eq("user_id", user.userId)
        : Promise.resolve({ data: [] }),
      user
        ? supabase
            .from("follows")
            .select("target_type, target_id")
            .eq("follower_user_id", user.userId)
        : Promise.resolve({ data: [] }),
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

  const posts: FeedPostItem[] = (postsRes.data ?? []).map((row) => {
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
    const tags =
      (row.post_tags as unknown as {
        services: { id: string; provider_id: string; name: string } | null;
        products: { id: string; name: string } | null;
      }[]) ?? [];

    const authorKind = pet ? "pet" : "provider";
    const targetId = pet?.id ?? prov?.id ?? "";

    return {
      id: row.id,
      authorKind,
      targetId,
      authorName: pet?.name ?? prov?.business_name ?? "AXPET",
      authorHref: pet
        ? `/pet/${pet.id}`
        : prov
        ? `/profissional/${prov.slug}`
        : "/feed",
      authorAvatar: pet?.avatar_url ?? prov?.logo_url ?? null,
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
      <FeedClient currentUserId={user?.userId ?? null} initialPosts={posts} />
    </div>
  );
}

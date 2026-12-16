import Link from "next/link";
import { Calendar, Ticket } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  DEFAULT_COMMUNITY_RULES,
  type CommunityTopic,
} from "@/lib/community-labels";
import {
  CommunityFeed,
  type CommunityCommentItem,
  type CommunityPostItem,
} from "@/components/community/CommunityFeed";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Comunidade Pet — AXPET",
  description:
    "Espaço da comunidade AXPET para tutores, profissionais e empresas: doações, pedidos de ajuda, achados e perdidos, anúncios e dicas pet.",
};

export default async function ComunidadePage() {
  const currentUser = await getCurrentUserContext();

  let requireApproval = true;
  let rulesText = DEFAULT_COMMUNITY_RULES;
  let telepetUrl = "";
  let revistaUrl = "";
  let approvedMembersCount = 0;
  let membershipStatus: "none" | "pending" | "approved" | "rejected" | "banned" =
    "none";
  let posts: CommunityPostItem[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();

      const [settingsRes, countRes, memberRes, postsRes] = await Promise.all([
        supabase
          .from("platform_settings")
          .select(
            "community_require_approval, community_rules, telepet_url, revista_url"
          )
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from("community_members")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved"),
        currentUser
          ? supabase
              .from("community_members")
              .select("status")
              .eq("user_id", currentUser.userId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        supabase
          .from("community_posts")
          .select(
            "id, author_id, author_provider_id, topic, title, content, image_url, city, contact_info, is_pinned, status, likes_count, comments_count, created_at, profiles!community_posts_author_id_fkey(full_name), providers(business_name, slug, type)"
          )
          .eq("status", "published")
          .order("is_pinned", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (settingsRes.data) {
        if (typeof settingsRes.data.community_require_approval === "boolean") {
          requireApproval = settingsRes.data.community_require_approval;
        }
        if (settingsRes.data.community_rules?.trim()) {
          rulesText = settingsRes.data.community_rules;
        }
        if (settingsRes.data.telepet_url?.trim()) {
          telepetUrl = settingsRes.data.telepet_url.trim();
        }
        if (settingsRes.data.revista_url?.trim()) {
          revistaUrl = settingsRes.data.revista_url.trim();
        }
      }

      approvedMembersCount = countRes.count ?? 0;

      if (currentUser?.profile.is_admin) {
        membershipStatus = "approved";
      } else if (memberRes.data?.status) {
        membershipStatus = memberRes.data.status as typeof membershipStatus;
      }

      const rawPosts = postsRes.data ?? [];
      const postIds = rawPosts.map((p) => p.id as string);

      const likedSet = new Set<string>();
      const commentsByPost = new Map<string, CommunityCommentItem[]>();

      if (postIds.length > 0) {
        const [likesRes, commentsRes] = await Promise.all([
          currentUser
            ? supabase
                .from("community_post_likes")
                .select("post_id")
                .eq("user_id", currentUser.userId)
                .in("post_id", postIds)
            : Promise.resolve({ data: [] }),
          supabase
            .from("community_comments")
            .select(
              "id, post_id, author_id, content, created_at, profiles!community_comments_author_id_fkey(full_name)"
            )
            .in("post_id", postIds)
            .order("created_at", { ascending: true }),
        ]);

        for (const l of likesRes.data ?? []) {
          likedSet.add(l.post_id as string);
        }

        for (const c of commentsRes.data ?? []) {
          const prof = c.profiles as unknown as { full_name: string } | null;
          const list = commentsByPost.get(c.post_id) ?? [];
          list.push({
            id: c.id,
            post_id: c.post_id,
            author_id: c.author_id,
            author_name: prof?.full_name || "Membro AXPET",
            content: c.content,
            created_at: c.created_at,
          });
          commentsByPost.set(c.post_id, list);
        }
      }

      posts = rawPosts.map((row) => {
        const prof = row.profiles as unknown as { full_name: string } | null;
        const prov = row.providers as unknown as {
          business_name: string;
          slug: string;
          type: string;
        } | null;

        return {
          id: row.id,
          author_id: row.author_id,
          author_name: prof?.full_name || "Membro AXPET",
          provider_name: prov?.business_name ?? null,
          provider_slug: prov?.slug ?? null,
          provider_type: prov?.type ?? null,
          topic: row.topic as CommunityTopic,
          title: row.title,
          content: row.content,
          image_url: row.image_url,
          city: row.city || "",
          contact_info: row.contact_info || "",
          is_pinned: Boolean(row.is_pinned),
          likes_count: row.likes_count ?? 0,
          comments_count: row.comments_count ?? 0,
          liked_by_me: likedSet.has(row.id),
          created_at: row.created_at,
          comments: commentsByPost.get(row.id) ?? [],
        };
      });
    } catch {
      // mantém estado seguro em caso de erro temporário
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#5B1A7E]/15 bg-gradient-to-r from-[#EFE6F7] to-[#FFF7EE] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#5B1A7E] text-white">
            <Calendar className="h-5 w-5 text-[#FFB800]" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#5B1A7E]">
              Eventos Pet &amp; Ingressos
            </p>
            <p className="text-xs text-[#6E6A78]">
              Encontros, feiras de adoção e palestras com ingresso em QR Code.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/comunidade/eventos"
            className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold text-white"
          >
            <Ticket className="h-3.5 w-3.5" />
            Ver Eventos
          </Link>
          <Link
            href="/comunidade/eventos/promotor"
            className="inline-flex h-9 items-center rounded-full border border-[#5B1A7E]/25 bg-white px-4 text-xs font-extrabold text-[#5B1A7E] hover:bg-[#EFE6F7]"
          >
            Criar Evento
          </Link>
        </div>
      </div>

      <CommunityFeed
        currentUser={
          currentUser
            ? {
                userId: currentUser.userId,
                fullName: currentUser.profile.full_name,
                isAdmin: currentUser.profile.is_admin,
                providerId: currentUser.provider?.id ?? null,
                providerName: currentUser.provider?.business_name ?? null,
                providerSlug: currentUser.provider?.slug ?? null,
                providerType: currentUser.provider?.type ?? null,
              }
            : null
        }
        initialMembershipStatus={membershipStatus}
        requireApproval={requireApproval}
        rulesText={rulesText}
        telepetUrl={telepetUrl}
        revistaUrl={revistaUrl}
        initialMembersCount={approvedMembersCount}
        initialPosts={posts}
      />
    </div>
  );
}

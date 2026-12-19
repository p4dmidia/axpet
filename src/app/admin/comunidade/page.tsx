import { requireAdminContext } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/server";
import { type CommunityTopic } from "@/lib/community-labels";
import {
  CommunityModerationManager,
  type AdminCommunityMember,
  type AdminCommunityPost,
} from "@/components/admin/CommunityModerationManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Moderação da Comunidade Pet — Admin AXPET",
};

export default async function AdminComunidadePage() {
  const adminUser = await requireAdminContext();
  const supabase = createAdminClient();

  const [membersRes, postsRes] = await Promise.all([
    supabase
      .from("community_members")
      .select(
        "id, user_id, status, join_message, created_at, profiles!community_members_user_id_fkey(full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("community_posts")
      .select(
        "id, topic, title, content, city, is_pinned, status, moderation_note, likes_count, comments_count, created_at, profiles!community_posts_author_id_fkey(full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const members: AdminCommunityMember[] = (membersRes.data ?? []).map((m) => {
    const prof = m.profiles as unknown as {
      full_name: string;
      email: string;
    } | null;
    return {
      id: m.id,
      user_id: m.user_id,
      full_name: prof?.full_name || "Usuário",
      email: prof?.email || "",
      status: m.status as AdminCommunityMember["status"],
      join_message: m.join_message || "",
      created_at: m.created_at,
    };
  });

  const posts: AdminCommunityPost[] = (postsRes.data ?? []).map((p) => {
    const prof = p.profiles as unknown as {
      full_name: string;
      email: string;
    } | null;
    return {
      id: p.id,
      topic: p.topic as CommunityTopic,
      title: p.title,
      content: p.content,
      city: p.city || "",
      is_pinned: Boolean(p.is_pinned),
      status: p.status as "published" | "hidden",
      moderation_note: p.moderation_note,
      likes_count: p.likes_count ?? 0,
      comments_count: p.comments_count ?? 0,
      author_name: prof?.full_name || "Membro",
      author_email: prof?.email || "",
      created_at: p.created_at,
    };
  });

  return (
    <CommunityModerationManager
      adminUserId={adminUser.userId}
      initialMembers={members}
      initialPosts={posts}
    />
  );
}

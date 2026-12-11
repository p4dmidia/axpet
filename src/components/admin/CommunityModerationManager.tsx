"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Pin,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { COMMUNITY_TOPICS, type CommunityTopic } from "@/lib/community-labels";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface AdminCommunityMember {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  status: "pending" | "approved" | "rejected" | "banned";
  join_message: string;
  created_at: string;
}

export interface AdminCommunityPost {
  id: string;
  topic: CommunityTopic;
  title: string;
  content: string;
  city: string;
  is_pinned: boolean;
  status: "published" | "hidden";
  moderation_note: string | null;
  likes_count: number;
  comments_count: number;
  author_name: string;
  author_email: string;
  created_at: string;
}

const MEMBER_STATUS_META: Record<
  AdminCommunityMember["status"],
  { label: string; cls: string }
> = {
  pending: { label: "Pendente", cls: "bg-[#FFB800]/20 text-[#9A6B00]" },
  approved: { label: "Aprovado", cls: "bg-[#22A861]/15 text-[#22A861]" },
  rejected: { label: "Recusado", cls: "bg-[#6E6A78]/15 text-[#6E6A78]" },
  banned: { label: "Banido", cls: "bg-[#E5484D]/15 text-[#E5484D]" },
};

export function CommunityModerationManager({
  adminUserId,
  initialMembers,
  initialPosts,
}: {
  adminUserId: string;
  initialMembers: AdminCommunityMember[];
  initialPosts: AdminCommunityPost[];
}) {
  const router = useRouter();
  const [section, setSection] = useState<"members" | "posts">("members");
  const [members, setMembers] = useState(initialMembers);
  const [posts, setPosts] = useState(initialPosts);
  const [memberFilter, setMemberFilter] = useState<
    "all" | "pending" | "approved" | "banned"
  >("all");
  const [postFilter, setPostFilter] = useState<"all" | "published" | "hidden">(
    "all"
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const pendingCount = members.filter((m) => m.status === "pending").length;

  const filteredMembers =
    memberFilter === "all"
      ? members
      : members.filter((m) => m.status === memberFilter);

  const filteredPosts =
    postFilter === "all"
      ? posts
      : posts.filter((p) => p.status === postFilter);

  async function updateMemberStatus(
    member: AdminCommunityMember,
    nextStatus: AdminCommunityMember["status"]
  ) {
    setBusyId(member.id);
    setError(null);
    setSuccess(null);
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("community_members")
        .update({
          status: nextStatus,
          reviewed_by: adminUserId,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", member.id);

      if (updErr) {
        setError("Erro ao atualizar membro: " + updErr.message);
        return;
      }

      if (nextStatus === "approved") {
        await supabase.from("notifications").insert({
          user_id: member.user_id,
          title: "Bem-vindo(a) à Comunidade Pet!",
          body: "Seu pedido para participar da Comunidade Pet AXPET foi aprovado. Você já pode publicar e comentar!",
          link_url: "/comunidade",
        });
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: nextStatus } : m))
      );
      setSuccess(
        `Status de ${member.full_name} atualizado para "${MEMBER_STATUS_META[nextStatus].label}".`
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function togglePostVisibility(post: AdminCommunityPost) {
    setBusyId(post.id);
    setError(null);
    setSuccess(null);
    const nextStatus = post.status === "published" ? "hidden" : "published";
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("community_posts")
        .update({
          status: nextStatus,
          moderation_note:
            nextStatus === "hidden"
              ? "Ocultada pela moderação por violar regras de boa conduta."
              : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", post.id);

      if (updErr) {
        setError("Erro ao moderar publicação: " + updErr.message);
        return;
      }

      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p))
      );
      setSuccess(
        nextStatus === "hidden"
          ? "Publicação ocultada do feed da comunidade."
          : "Publicação restaurada no feed."
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function togglePostPin(post: AdminCommunityPost) {
    setBusyId(post.id);
    setError(null);
    setSuccess(null);
    const nextPinned = !post.is_pinned;
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("community_posts")
        .update({ is_pinned: nextPinned })
        .eq("id", post.id);

      if (updErr) {
        setError("Erro ao fixar publicação: " + updErr.message);
        return;
      }

      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, is_pinned: nextPinned } : p
        )
      );
      setSuccess(
        nextPinned
          ? "Publicação fixada no topo da Comunidade Pet!"
          : "Publicação desafixada."
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deletePost(postId: string) {
    setBusyId(postId);
    setError(null);
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from("community_posts")
        .delete()
        .eq("id", postId);
      if (delErr) {
        setError("Erro ao excluir publicação: " + delErr.message);
        return;
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setSuccess("Publicação excluída definitivamente.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSection("members")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-extrabold cursor-pointer",
            section === "members"
              ? "bg-[#5B1A7E] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
          )}
        >
          <Users className="h-4 w-4" />
          Membros & Pedidos ({members.length})
          {pendingCount > 0 && (
            <span className="rounded-full bg-[#FF7A00] px-2 py-0.5 text-[10px] text-white">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSection("posts")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-extrabold cursor-pointer",
            section === "posts"
              ? "bg-[#5B1A7E] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
          )}
        >
          Moderação de Postagens ({posts.length})
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {section === "members" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "pending", label: `Pendentes (${pendingCount})` },
                { id: "approved", label: "Aprovados" },
                { id: "banned", label: "Banidos" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMemberFilter(f.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer",
                  memberFilter === f.id
                    ? "bg-[#FF7A00] text-white"
                    : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredMembers.length === 0 ? (
            <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
              Nenhum membro encontrado nesta aba.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMembers.map((m) => {
                const badge = MEMBER_STATUS_META[m.status];
                return (
                  <div
                    key={m.id}
                    className="card-axpet flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-xs font-semibold text-[#6E6A78]">
                          {new Date(m.created_at).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                      <p className="font-display text-base font-extrabold text-[#5B1A7E]">
                        {m.full_name}{" "}
                        <span className="font-sans text-xs font-normal text-[#6E6A78]">
                          ({m.email})
                        </span>
                      </p>
                      {m.join_message && (
                        <p className="text-xs text-[#2B2B33]">
                          &ldquo;{m.join_message}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {m.status !== "approved" && (
                        <Button
                          type="button"
                          size="sm"
                          loading={busyId === m.id}
                          onClick={() => updateMemberStatus(m, "approved")}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aprovar
                        </Button>
                      )}
                      {m.status === "pending" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          loading={busyId === m.id}
                          onClick={() => updateMemberStatus(m, "rejected")}
                        >
                          <X className="h-3.5 w-3.5" />
                          Recusar
                        </Button>
                      )}
                      {m.status === "approved" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          loading={busyId === m.id}
                          onClick={() => updateMemberStatus(m, "banned")}
                          className="text-[#E5484D] hover:bg-[#E5484D]/10"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Suspender
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "Todas" },
                { id: "published", label: "Publicadas" },
                { id: "hidden", label: "Ocultadas" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPostFilter(f.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer",
                  postFilter === f.id
                    ? "bg-[#FF7A00] text-white"
                    : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredPosts.length === 0 ? (
            <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
              Nenhuma publicação encontrada nesta aba.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((p) => {
                const topicMeta =
                  COMMUNITY_TOPICS[p.topic] ?? COMMUNITY_TOPICS.chat;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "card-axpet space-y-2 p-4",
                      p.status === "hidden" && "opacity-65"
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${topicMeta.badgeClass}`}
                          >
                            {topicMeta.label}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              p.status === "published"
                                ? "bg-[#22A861]/15 text-[#22A861]"
                                : "bg-[#E5484D]/15 text-[#E5484D]"
                            }`}
                          >
                            {p.status === "published"
                              ? "Publicada"
                              : "Ocultada"}
                          </span>
                          {p.is_pinned && (
                            <span className="rounded-full bg-[#FFB800]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#9A6B00]">
                              Fixada
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                          {p.title}
                        </h3>
                        <p className="text-xs text-[#6E6A78]">
                          Por <strong>{p.author_name}</strong> ({p.author_email}
                          ) • {new Date(p.created_at).toLocaleDateString("pt-BR")}
                          {p.city ? ` • ${p.city}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          loading={busyId === p.id}
                          onClick={() => togglePostPin(p)}
                        >
                          <Pin className="h-3.5 w-3.5" />
                          {p.is_pinned ? "Desafixar" : "Fixar"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          loading={busyId === p.id}
                          onClick={() => togglePostVisibility(p)}
                        >
                          {p.status === "published" ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Ocultar
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Restaurar
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          loading={busyId === p.id}
                          onClick={() => deletePost(p.id)}
                          className="text-[#E5484D] hover:bg-[#E5484D]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir
                        </Button>
                      </div>
                    </div>

                    <p className="line-clamp-3 text-xs text-[#2B2B33]">
                      {p.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

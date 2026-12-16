"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Pin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadCompressedImage } from "@/lib/image-upload";
import {
  COMMUNITY_TOPIC_LIST,
  COMMUNITY_TOPICS,
  type CommunityTopic,
} from "@/lib/community-labels";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface CommunityCommentItem {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface CommunityPostItem {
  id: string;
  author_id: string;
  author_name: string;
  provider_name: string | null;
  provider_slug: string | null;
  provider_type: string | null;
  topic: CommunityTopic;
  title: string;
  content: string;
  image_url: string | null;
  city: string;
  contact_info: string;
  is_pinned: boolean;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  created_at: string;
  comments: CommunityCommentItem[];
}

interface CommunityCurrentUser {
  userId: string;
  fullName: string;
  isAdmin: boolean;
  providerId: string | null;
  providerName: string | null;
  providerSlug: string | null;
  providerType: string | null;
}

export function CommunityFeed({
  currentUser,
  initialMembershipStatus,
  requireApproval,
  rulesText,
  telepetUrl = "",
  revistaUrl = "",
  initialMembersCount,
  initialPosts,
}: {
  currentUser: CommunityCurrentUser | null;
  initialMembershipStatus:
    | "none"
    | "pending"
    | "approved"
    | "rejected"
    | "banned";
  requireApproval: boolean;
  rulesText: string;
  telepetUrl?: string;
  revistaUrl?: string;
  initialMembersCount: number;
  initialPosts: CommunityPostItem[];
}) {
  const router = useRouter();
  const [membershipStatus, setMembershipStatus] = useState(
    initialMembershipStatus
  );
  const [membersCount, setMembersCount] = useState(initialMembersCount);
  const [posts, setPosts] = useState<CommunityPostItem[]>(initialPosts);

  const [showRules, setShowRules] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Pedido de entrada na comunidade
  const [acceptedRules, setAcceptedRules] = useState(false);
  const [joinMessage, setJoinMessage] = useState("");
  const [joining, setJoining] = useState(false);

  // Nova publicação
  const [topic, setTopic] = useState<CommunityTopic>("donation");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [city, setCity] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [postAsProvider, setPostAsProvider] = useState(
    Boolean(currentUser?.providerId)
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<"all" | CommunityTopic>("all");

  // Comentários, curtidas e denúncia
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [busyCommentPostId, setBusyCommentPostId] = useState<string | null>(
    null
  );
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canInteract =
    Boolean(currentUser) &&
    (membershipStatus === "approved" || Boolean(currentUser?.isAdmin));

  const filteredPosts = useMemo(() => {
    const norm = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const q = norm(searchQuery.trim());

    return posts.filter((p) => {
      if (topicFilter !== "all" && p.topic !== topicFilter) return false;
      if (q) {
        const hay = norm(
          `${p.title} ${p.content} ${p.city} ${p.author_name} ${p.provider_name ?? ""}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, searchQuery, topicFilter]);

  async function handleJoinCommunity(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) return;
    setError(null);
    setSuccess(null);

    if (!acceptedRules) {
      setError(
        "Você precisa ler e concordar com as Regras de Boa Conduta para participar."
      );
      return;
    }

    setJoining(true);
    try {
      const supabase = createClient();
      const targetStatus = requireApproval ? "pending" : "approved";
      const { error: insErr } = await supabase
        .from("community_members")
        .insert({
          user_id: currentUser.userId,
          status: targetStatus,
          join_message: joinMessage.trim(),
          accepted_rules_at: new Date().toISOString(),
        });

      if (insErr) {
        setError("Não foi possível enviar sua solicitação: " + insErr.message);
        return;
      }

      setMembershipStatus(targetStatus);
      if (targetStatus === "approved") {
        setMembersCount((c) => c + 1);
        setSuccess("Bem-vindo(a) à Comunidade Pet! Você já pode publicar.");
      } else {
        setSuccess(
          "Solicitação enviada! Assim que a equipe AXPET aprovar, você poderá publicar e comentar."
        );
      }
      router.refresh();
    } catch {
      setError("Erro de conexão ao solicitar participação.");
    } finally {
      setJoining(false);
    }
  }

  async function handleUploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !currentUser) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const url = await uploadCompressedImage({
        file,
        bucket: "social-media",
        userId: currentUser.userId,
        prefix: "comunidade",
        maxWidth: 1200,
      });
      setImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar imagem.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || !canInteract) return;
    setError(null);
    setSuccess(null);

    if (title.trim().length < 3) {
      setError("Informe um título com pelo menos 3 caracteres.");
      return;
    }
    if (content.trim().length < 10) {
      setError("Escreva um pouco mais de detalhes na sua publicação.");
      return;
    }

    setPublishing(true);
    try {
      const supabase = createClient();
      const useProv = Boolean(postAsProvider && currentUser.providerId);
      const { data: created, error: insErr } = await supabase
        .from("community_posts")
        .insert({
          author_id: currentUser.userId,
          author_provider_id: useProv ? currentUser.providerId : null,
          topic,
          title: title.trim(),
          content: content.trim(),
          image_url: imageUrl,
          city: city.trim(),
          contact_info: contactInfo.trim(),
          status: "published",
        })
        .select("id, created_at")
        .single();

      if (insErr || !created) {
        setError("Erro ao publicar na comunidade: " + (insErr?.message ?? ""));
        return;
      }

      const newPost: CommunityPostItem = {
        id: created.id,
        author_id: currentUser.userId,
        author_name: currentUser.fullName || "Membro AXPET",
        provider_name: useProv ? currentUser.providerName : null,
        provider_slug: useProv ? currentUser.providerSlug : null,
        provider_type: useProv ? currentUser.providerType : null,
        topic,
        title: title.trim(),
        content: content.trim(),
        image_url: imageUrl,
        city: city.trim(),
        contact_info: contactInfo.trim(),
        is_pinned: false,
        likes_count: 0,
        comments_count: 0,
        liked_by_me: false,
        created_at: created.created_at,
        comments: [],
      };

      setPosts((prev) => {
        const pinned = prev.filter((p) => p.is_pinned);
        const regular = prev.filter((p) => !p.is_pinned);
        return [...pinned, newPost, ...regular];
      });

      setTitle("");
      setContent("");
      setCity("");
      setContactInfo("");
      setImageUrl(null);
      setShowCreateForm(false);
      setSuccess("Publicação enviada na Comunidade Pet!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao publicar.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleToggleLike(post: CommunityPostItem) {
    if (!currentUser || !canInteract) {
      setError("Participe da Comunidade Pet para curtir publicações.");
      return;
    }

    const willLike = !post.liked_by_me;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              liked_by_me: willLike,
              likes_count: Math.max(0, p.likes_count + (willLike ? 1 : -1)),
            }
          : p
      )
    );

    const supabase = createClient();
    if (willLike) {
      await supabase
        .from("community_post_likes")
        .insert({ post_id: post.id, user_id: currentUser.userId });
    } else {
      await supabase
        .from("community_post_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", currentUser.userId);
    }
  }

  async function handleAddComment(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!currentUser || !canInteract) return;
    const text = (commentDraft[postId] ?? "").trim();
    if (!text) return;

    setBusyCommentPostId(postId);
    setError(null);
    try {
      const supabase = createClient();
      const { data: created, error: insErr } = await supabase
        .from("community_comments")
        .insert({
          post_id: postId,
          author_id: currentUser.userId,
          content: text,
        })
        .select("id, created_at")
        .single();

      if (insErr || !created) {
        setError("Erro ao comentar: " + (insErr?.message ?? ""));
        return;
      }

      const newComment: CommunityCommentItem = {
        id: created.id,
        post_id: postId,
        author_id: currentUser.userId,
        author_name: currentUser.fullName || "Membro AXPET",
        content: text,
        created_at: created.created_at,
      };

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments_count: p.comments_count + 1,
                comments: [...p.comments, newComment],
              }
            : p
        )
      );
      setCommentDraft((prev) => ({ ...prev, [postId]: "" }));
    } finally {
      setBusyCommentPostId(null);
    }
  }

  async function handleDeletePost(postId: string) {
    setDeletingPostId(postId);
    setError(null);
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from("community_posts")
        .delete()
        .eq("id", postId);
      if (delErr) {
        setError("Não foi possível excluir: " + delErr.message);
        return;
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setSuccess("Publicação excluída.");
      router.refresh();
    } finally {
      setDeletingPostId(null);
    }
  }

  async function handleSendReport(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!currentUser) {
      setError("Faça login para denunciar uma publicação.");
      return;
    }
    if (reportReason.trim().length < 5) {
      setError("Descreva brevemente o motivo da denúncia.");
      return;
    }

    setSendingReport(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: repErr } = await supabase.from("reports").insert({
        reporter_id: currentUser.userId,
        target_type: "community_post",
        target_id: postId,
        reason: reportReason.trim(),
        status: "open",
      });
      if (repErr) {
        setError("Erro ao enviar denúncia: " + repErr.message);
        return;
      }
      setReportingPostId(null);
      setReportReason("");
      setSuccess("Denúncia enviada para a moderação da AXPET. Obrigado!");
    } finally {
      setSendingReport(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Comunidade Pet */}
      <section className="bg-brand-purple-gradient relative overflow-hidden rounded-[24px] p-6 text-white shadow-[0_14px_32px_-8px_rgba(91,26,126,0.3)] sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold">
              <Users className="h-3.5 w-3.5 text-[#FFB800]" />
              {membersCount}{" "}
              {membersCount === 1 ? "membro ativo" : "membros ativos"}
            </span>
            <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
              Comunidade Pet AXPET
            </h1>
            <p className="max-w-xl text-sm text-white/85">
              Espaço aberto para aproximar tutores, profissionais e empresas:
              divulgue doações, peça ajuda, compartilhe achados e perdidos,
              anúncios e dicas de cuidado!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {telepetUrl && (
              <a
                href={telepetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#22A861] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#1b8a4f]"
              >
                <Stethoscope className="h-4 w-4" />
                TelePet
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {revistaUrl && (
              <a
                href={revistaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#5B1A7E] shadow-sm hover:bg-[#EFE6F7]"
              >
                <BookOpen className="h-4 w-4 text-[#FF7A00]" />
                Revista Online
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setShowRules((prev) => !prev)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#FFB800]" />
              {showRules ? "Ocultar regras" : "Regras de boa conduta"}
            </button>

            {canInteract && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSuccess(null);
                  setShowCreateForm((prev) => !prev);
                }}
                className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-extrabold text-white shadow-md cursor-pointer"
              >
                {showCreateForm ? (
                  <>
                    <X className="h-4 w-4" />
                    Fechar
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Nova publicação
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Regras de Boa Conduta (expansível) */}
      {showRules && (
        <section className="card-axpet border-2 border-[#5B1A7E]/15 bg-[#FBF8FD] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-[#5B1A7E]">
              <ShieldCheck className="h-5 w-5 text-[#FF7A00]" />
              Regras de Boa Conduta da Comunidade Pet
            </h2>
            <button
              type="button"
              onClick={() => setShowRules(false)}
              className="text-xs font-bold text-[#6E6A78] hover:text-[#5B1A7E] cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[#2B2B33]">
            {rulesText}
          </p>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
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

      {/* Bloco de participação / status do usuário */}
      {!currentUser ? (
        <section className="card-axpet flex flex-col items-start justify-between gap-4 border-2 border-[#FF7A00]/25 bg-[#FFF7EE] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
              Quer participar e publicar na Comunidade Pet?
            </h2>
            <p className="text-xs text-[#6E6A78]">
              Apenas tutores, profissionais e empresas cadastrados podem pedir
              para participar, publicar, curtir e comentar.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href="/entrar?next=/comunidade"
              className="bg-brand-orange-gradient inline-flex h-10 items-center rounded-full px-5 text-xs font-bold text-white"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex h-10 items-center rounded-full bg-white px-5 text-xs font-bold text-[#5B1A7E] border border-[#5B1A7E]/20 hover:bg-[#EFE6F7]"
            >
              Criar conta grátis
            </Link>
          </div>
        </section>
      ) : membershipStatus === "none" ? (
        <section className="card-axpet space-y-4 border-2 border-[#FF7A00]/30 bg-white p-6">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
              <UserCheck className="h-5 w-5 text-[#FF7A00]" />
              Participar da Comunidade Pet
            </h2>
            <p className="mt-1 text-xs text-[#6E6A78]">
              Leia as regras de boa conduta abaixo e{" "}
              {requireApproval
                ? "envie seu pedido para participar (aprovado pela equipe AXPET)."
                : "entre imediatamente para começar a publicar!"}
            </p>
          </div>

          <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
            <p className="mb-1.5 text-xs font-extrabold text-[#5B1A7E]">
              Regras de Boa Conduta:
            </p>
            <p className="whitespace-pre-line text-xs leading-relaxed text-[#2B2B33]">
              {rulesText}
            </p>
          </div>

          <form onSubmit={handleJoinCommunity} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Apresentação rápida (opcional)
              </label>
              <input
                type="text"
                value={joinMessage}
                onChange={(e) => setJoinMessage(e.target.value)}
                placeholder="Ex.: Sou tutora do Thor e quero acompanhar adoções e dicas!"
                className="h-10 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={acceptedRules}
                onChange={(e) => setAcceptedRules(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF7A00]"
              />
              <span>
                Li e concordo em seguir todas as Regras de Boa Conduta da
                Comunidade Pet AXPET. *
              </span>
            </label>

            <Button type="submit" loading={joining}>
              <UserCheck className="h-4 w-4" />
              {requireApproval
                ? "Pedir para participar"
                : "Entrar na Comunidade Pet"}
            </Button>
          </form>
        </section>
      ) : membershipStatus === "pending" ? (
        <section className="flex items-center gap-3 rounded-2xl border border-[#FFB800]/40 bg-[#FFF7E6] p-4 text-sm font-bold text-[#9A6B00]">
          <Clock className="h-5 w-5 shrink-0 text-[#FF7A00]" />
          <span>
            Seu pedido para participar da Comunidade Pet foi enviado e está
            aguardando aprovação da equipe AXPET.
          </span>
        </section>
      ) : membershipStatus === "rejected" || membershipStatus === "banned" ? (
        <section className="flex items-center gap-3 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-4 text-sm font-bold text-[#E5484D]">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {membershipStatus === "banned"
              ? "Sua participação na Comunidade Pet está suspensa pela moderação."
              : "Seu pedido de participação não foi aprovado no momento."}
          </span>
        </section>
      ) : null}

      {/* Formulário recolhível de Nova Publicação */}
      {canInteract && showCreateForm && (
        <section className="card-axpet p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
              <Plus className="h-5 w-5 text-[#FF7A00]" />
              Publicar na Comunidade Pet
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-1.5 text-xs font-bold text-[#5B1A7E] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          </div>

          <form onSubmit={handleCreatePost} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Tema da publicação *
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value as CommunityTopic)}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  {COMMUNITY_TOPIC_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Título *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={COMMUNITY_TOPICS[topic].placeholder}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Descrição / Detalhes *
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Descreva com clareza sua doação, pedido de ajuda, pet perdido/encontrado, anúncio ou dica..."
                className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Cidade / Bairro (opcional)
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex.: São Paulo - SP (Pinheiros)"
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  WhatsApp / Contato (opcional)
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Ex.: (11) 99999-9999"
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
                <Camera className="h-4 w-4" />
                {uploadingPhoto
                  ? "Enviando foto..."
                  : imageUrl
                  ? "Trocar foto"
                  : "Adicionar foto (opcional)"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingPhoto}
                  onChange={handleUploadPhoto}
                />
              </label>

              {imageUrl && (
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Prévia"
                    className="h-12 w-12 rounded-xl object-cover border border-[#5B1A7E]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="text-xs font-bold text-[#E5484D] hover:underline cursor-pointer"
                  >
                    Remover
                  </button>
                </div>
              )}
            </div>

            {currentUser?.providerId && currentUser.providerName && (
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#5B1A7E]">
                <input
                  type="checkbox"
                  checked={postAsProvider}
                  onChange={(e) => setPostAsProvider(e.target.checked)}
                  className="h-4 w-4 accent-[#FF7A00]"
                />
                Publicar com selo profissional de {currentUser.providerName}
              </label>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                loading={publishing}
                disabled={uploadingPhoto}
              >
                <Send className="h-4 w-4" />
                Publicar agora
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowCreateForm(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Filtros e busca do feed */}
      <section className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar na comunidade por tema, cidade, doação, ração..."
            className="h-11 w-full rounded-full border border-[#5B1A7E]/15 bg-white pr-10 pl-11 text-sm focus:border-[#FF7A00] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[#6E6A78] hover:bg-[#EFE6F7] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTopicFilter("all")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
              topicFilter === "all"
                ? "bg-[#5B1A7E] text-white"
                : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
            )}
          >
            Todos ({posts.length})
          </button>
          {COMMUNITY_TOPIC_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopicFilter(t.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                topicFilter === t.id
                  ? "bg-[#5B1A7E] text-white"
                  : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Feed de publicações */}
      {filteredPosts.length === 0 ? (
        <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
          Nenhuma publicação encontrada neste tema ainda.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const topicMeta =
              COMMUNITY_TOPICS[post.topic] ?? COMMUNITY_TOPICS.chat;
            const isAuthorOrAdmin =
              Boolean(currentUser) &&
              (currentUser?.userId === post.author_id || currentUser?.isAdmin);

            return (
              <article
                key={post.id}
                className={cn(
                  "card-axpet space-y-3 p-5",
                  post.is_pinned && "border-2 border-[#FFB800]/50 bg-[#FFFDF8]"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {post.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB800]/25 px-2.5 py-0.5 text-[11px] font-extrabold text-[#9A6B00]">
                          <Pin className="h-3 w-3" />
                          Fixado
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${topicMeta.badgeClass}`}
                      >
                        {topicMeta.label}
                      </span>
                      <span className="text-[11px] font-semibold text-[#6E6A78]">
                        {new Date(post.created_at).toLocaleDateString("pt-BR")}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-extrabold text-[#3D0F57]">
                        {post.author_name}
                      </span>
                      {post.provider_name && post.provider_slug ? (
                        <Link
                          href={`/profissional/${post.provider_slug}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                        >
                          <Building2 className="h-3 w-3" />
                          {post.provider_name}
                        </Link>
                      ) : (
                        <span className="rounded-full bg-[#FBF8FD] px-2 py-0.5 text-[10px] font-bold text-[#6E6A78] border border-[#5B1A7E]/10">
                          Tutor
                        </span>
                      )}
                    </div>
                  </div>

                  {isAuthorOrAdmin && (
                    <button
                      type="button"
                      disabled={deletingPostId === post.id}
                      onClick={() => handleDeletePost(post.id)}
                      aria-label="Excluir publicação"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-[#E5484D] hover:bg-[#E5484D]/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  )}
                </div>

                <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
                  {post.title}
                </h3>

                <p className="whitespace-pre-line text-sm leading-relaxed text-[#2B2B33]">
                  {post.content}
                </p>

                {post.image_url && (
                  <div className="overflow-hidden rounded-2xl border border-[#5B1A7E]/10 bg-[#FBF8FD]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.image_url}
                      alt={post.title}
                      className="max-h-96 w-full object-cover"
                    />
                  </div>
                )}

                {(post.city || post.contact_info) && (
                  <div className="flex flex-wrap gap-3 text-xs font-bold text-[#5B1A7E]">
                    {post.city && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF8FD] px-3 py-1 border border-[#5B1A7E]/10">
                        <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                        {post.city}
                      </span>
                    )}
                    {post.contact_info && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7EE] px-3 py-1 border border-[#FF7A00]/20 text-[#C85A00]">
                        <Phone className="h-3.5 w-3.5" />
                        Contato: {post.contact_info}
                      </span>
                    )}
                  </div>
                )}

                {/* Ações do post */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#5B1A7E]/10 pt-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                        post.liked_by_me
                          ? "bg-[#E5484D]/15 text-[#E5484D]"
                          : "bg-[#FBF8FD] text-[#5B1A7E] hover:bg-[#EFE6F7]"
                      )}
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4",
                          post.liked_by_me && "fill-[#E5484D]"
                        )}
                      />
                      {post.likes_count}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenCommentsId(
                          openCommentsId === post.id ? null : post.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF8FD] px-3 py-1.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {post.comments_count}{" "}
                      {post.comments_count === 1 ? "comentário" : "comentários"}
                    </button>
                  </div>

                  {currentUser && currentUser.userId !== post.author_id && (
                    <button
                      type="button"
                      onClick={() =>
                        setReportingPostId(
                          reportingPostId === post.id ? null : post.id
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#6E6A78] hover:text-[#E5484D] cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Denunciar
                    </button>
                  )}
                </div>

                {/* Formulário de denúncia */}
                {reportingPostId === post.id && (
                  <form
                    onSubmit={(e) => handleSendReport(e, post.id)}
                    className="flex flex-col gap-2 rounded-2xl border border-[#E5484D]/25 bg-[#E5484D]/5 p-3 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Informe o motivo da denúncia (ex.: spam, fora das regras)..."
                      className="h-9 flex-1 rounded-xl border border-[#E5484D]/30 bg-white px-3 text-xs"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="danger"
                      loading={sendingReport}
                    >
                      Enviar denúncia
                    </Button>
                  </form>
                )}

                {/* Comentários */}
                {openCommentsId === post.id && (
                  <div className="space-y-3 rounded-2xl bg-[#FBF8FD] p-3.5">
                    {post.comments.length === 0 ? (
                      <p className="text-xs text-[#6E6A78]">
                        Nenhum comentário ainda. Seja o primeiro a responder!
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl bg-white p-2.5 text-xs shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-[#5B1A7E]">
                                {c.author_name}
                              </span>
                              <span className="text-[10px] text-[#6E6A78]">
                                {new Date(c.created_at).toLocaleDateString(
                                  "pt-BR"
                                )}
                              </span>
                            </div>
                            <p className="mt-1 text-[#2B2B33]">{c.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {canInteract ? (
                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={commentDraft[post.id] ?? ""}
                          onChange={(e) =>
                            setCommentDraft((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Escreva um comentário..."
                          className="h-9 flex-1 rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs focus:border-[#FF7A00] focus:outline-none"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          loading={busyCommentPostId === post.id}
                        >
                          Enviar
                        </Button>
                      </form>
                    ) : (
                      <p className="text-[11px] font-bold text-[#6E6A78]">
                        Participe da Comunidade Pet para comentar nesta
                        publicação.
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

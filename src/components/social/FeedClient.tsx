"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bookmark,
  CalendarCheck,
  Flag,
  Heart,
  MessageCircle,
  PawPrint,
  Send,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { Button } from "@/components/ui/Button";
import { TrackedAdLink } from "@/components/ads/TrackedAdLink";

export interface FeedNativeAdItem {
  campaignId: string;
  providerName: string;
  providerLogo: string | null;
  headline: string;
  cityLabel: string;
  href: string;
}

export interface FeedComment {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface FeedPostItem {
  id: string;
  postType?: "feed" | "reel";
  authorKind: "pet" | "provider";
  targetId: string;
  authorName: string;
  authorHref: string;
  authorAvatar: string | null;
  petSpecies?: string | null;
  petBreed?: string | null;
  providerCity?: string | null;
  recommendationScore?: number;
  recommendationReason?: string;
  caption: string | null;
  mediaUrl: string;
  mediaType: "image" | "video";
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  followedByMe: boolean;
  createdAt: string;
  taggedServices: { id: string; providerId: string; name: string }[];
  taggedProducts: { id: string; name: string }[];
}

export function FeedClient({
  currentUserId,
  initialPosts,
  nativeAds = [],
  adFrequencyEvery = 7,
}: {
  currentUserId: string | null;
  initialPosts: FeedPostItem[];
  nativeAds?: FeedNativeAdItem[];
  adFrequencyEvery?: number;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"for_you" | "following">("for_you");
  const [posts, setPosts] = useState(initialPosts);

  function recordSignal(
    action: "like" | "save" | "comment" | "follow",
    post: FeedPostItem
  ) {
    if (!currentUserId || !post.targetId) return;
    fetch("/api/social/signal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        authorKind: post.authorKind,
        targetId: post.targetId,
        petSpecies: post.petSpecies ?? null,
        petBreed: post.petBreed ?? null,
        providerCity: post.providerCity ?? null,
      }),
    }).catch(() => {});
  }
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentsMap, setCommentsMap] = useState<Record<string, FeedComment[]>>(
    {}
  );
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportSentId, setReportSentId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function requireLogin() {
    if (!currentUserId) {
      router.push("/entrar?next=/feed");
      return false;
    }
    return true;
  }

  async function toggleLike(post: FeedPostItem) {
    if (!requireLogin()) return;
    const supabase = createClient();
    const nextLiked = !post.likedByMe;
    const nextCount = Math.max(0, post.likesCount + (nextLiked ? 1 : -1));

    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? { ...p, likedByMe: nextLiked, likesCount: nextCount }
          : p
      )
    );

    if (nextLiked) {
      await supabase
        .from("post_likes")
        .insert({ post_id: post.id, user_id: currentUserId! });
      recordSignal("like", post);
    } else {
      await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", currentUserId!);
    }
    await supabase
      .from("posts")
      .update({ likes_count: nextCount })
      .eq("id", post.id);
  }

  async function toggleSave(post: FeedPostItem) {
    if (!requireLogin()) return;
    const supabase = createClient();
    const nextSaved = !post.savedByMe;

    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, savedByMe: nextSaved } : p))
    );

    if (nextSaved) {
      await supabase
        .from("post_saves")
        .insert({ post_id: post.id, user_id: currentUserId! });
      recordSignal("save", post);
    } else {
      await supabase
        .from("post_saves")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", currentUserId!);
    }
  }

  async function toggleFollow(post: FeedPostItem) {
    if (!requireLogin()) return;
    const supabase = createClient();
    const nextFollow = !post.followedByMe;

    setPosts((prev) =>
      prev.map((p) =>
        p.targetId === post.targetId && p.authorKind === post.authorKind
          ? { ...p, followedByMe: nextFollow }
          : p
      )
    );

    if (nextFollow) {
      await supabase.from("follows").insert({
        follower_user_id: currentUserId!,
        target_type: post.authorKind,
        target_id: post.targetId,
      });
      recordSignal("follow", post);
    } else {
      await supabase
        .from("follows")
        .delete()
        .eq("follower_user_id", currentUserId!)
        .eq("target_type", post.authorKind)
        .eq("target_id", post.targetId);
    }
  }

  async function openComments(postId: string) {
    if (openCommentsId === postId) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(postId);
    if (!commentsMap[postId]) {
      const supabase = createClient();
      const { data } = await supabase
        .from("post_comments")
        .select("id, content, created_at, profiles(full_name)")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

      const mapped: FeedComment[] = (data ?? []).map((row) => {
        const prof = row.profiles as unknown as { full_name: string } | null;
        return {
          id: row.id,
          authorName: prof?.full_name || "Tutor AXPET",
          content: row.content,
          createdAt: row.created_at,
        };
      });
      setCommentsMap((prev) => ({ ...prev, [postId]: mapped }));
    }
  }

  async function submitComment(post: FeedPostItem) {
    if (!requireLogin()) return;
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      const supabase = createClient();
      const { data: created } = await supabase
        .from("post_comments")
        .insert({
          post_id: post.id,
          user_id: currentUserId!,
          content: commentText.trim(),
        })
        .select("id, content, created_at")
        .single();

      if (created) {
        const nextCount = post.commentsCount + 1;
        await supabase
          .from("posts")
          .update({ comments_count: nextCount })
          .eq("id", post.id);
        setCommentsMap((prev) => ({
          ...prev,
          [post.id]: [
            ...(prev[post.id] ?? []),
            {
              id: created.id,
              authorName: "Você",
              content: created.content,
              createdAt: created.created_at,
            },
          ],
        }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === post.id ? { ...p, commentsCount: nextCount } : p
          )
        );
        setCommentText("");
        recordSignal("comment", post);
      }
    } finally {
      setSendingComment(false);
    }
  }

  async function submitReport(postId: string) {
    if (!requireLogin()) return;
    if (!reportReason.trim()) return;
    const supabase = createClient();
    await supabase.from("reports").insert({
      reporter_id: currentUserId!,
      target_type: "post",
      target_id: postId,
      reason: reportReason.trim(),
    });
    setReportPostId(null);
    setReportReason("");
    setReportSentId(postId);
  }

  function handleShare(postId: string) {
    const url = `${window.location.origin}/feed#post-${postId}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(postId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const visiblePosts =
    activeTab === "following"
      ? posts
          .filter((p) => p.followedByMe)
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
      : posts;

  return (
    <div className="space-y-5">
      {/* Abas estilo Instagram / TikTok: Para seu Pet (For You) | Seguindo */}
      <div className="grid grid-cols-2 gap-2 rounded-full border border-[#5B1A7E]/15 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("for_you")}
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
            activeTab === "for_you"
              ? "bg-[#5B1A7E] text-white shadow-sm"
              : "text-[#5B1A7E] hover:bg-[#EFE6F7]"
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#FFB800]" />
          Para seu Pet
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("following")}
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
            activeTab === "following"
              ? "bg-[#5B1A7E] text-white shadow-sm"
              : "text-[#5B1A7E] hover:bg-[#EFE6F7]"
          }`}
        >
          <Users className="h-4 w-4" />
          Seguindo ({posts.filter((p) => p.followedByMe).length})
        </button>
      </div>

      {visiblePosts.length === 0 ? (
        <div className="card-axpet p-10 text-center space-y-3">
          <PawPrint className="mx-auto h-10 w-10 text-[#FF7A00]" />
          <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
            {activeTab === "following"
              ? "Você ainda não segue nenhum pet ou página com publicações"
              : "O feed está esperando a primeira foto!"}
          </h2>
          {activeTab === "following" ? (
            <button
              type="button"
              onClick={() => setActiveTab("for_you")}
              className="bg-brand-orange-gradient inline-flex h-10 items-center rounded-full px-5 text-xs font-extrabold text-white cursor-pointer"
            >
              Explorar aba Para seu Pet
            </button>
          ) : (
            <Link
              href="/postar"
              className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
            >
              Publicar agora
            </Link>
          )}
        </div>
      ) : (
        visiblePosts.map((post, idx) => {
          const shouldShowAdAfter =
            activeTab === "for_you" &&
            nativeAds.length > 0 &&
            ((idx + 1) % Math.max(1, adFrequencyEvery) === 0 ||
              (visiblePosts.length < adFrequencyEvery && idx === Math.min(1, visiblePosts.length - 1)));
          const adItem = shouldShowAdAfter
            ? nativeAds[
                Math.floor(idx / Math.max(1, adFrequencyEvery)) % nativeAds.length
              ]
            : null;

          return (
          <div key={post.id} className="space-y-5">
        <article
          id={`post-${post.id}`}
          className="card-axpet overflow-hidden"
        >
          {activeTab === "for_you" && post.recommendationReason && (
            <div className="flex items-center justify-between border-b border-[#5B1A7E]/10 bg-[#FBF8FD] px-4 py-1.5 text-[11px] font-bold text-[#5B1A7E]">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-[#FF7A00]" />
                {post.recommendationReason}
              </span>
              {post.postType === "reel" && (
                <span className="rounded-full bg-[#EFE6F7] px-2 py-0.5 text-[10px] font-extrabold text-[#5B1A7E]">
                  Reel
                </span>
              )}
            </div>
          )}
          {/* Cabeçalho do post */}
          <div className="flex items-center justify-between gap-3 p-4">
            <Link href={post.authorHref} className="flex items-center gap-3">
              <div className="story-ring rounded-full p-0.5">
                <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                  {post.authorAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.authorAvatar}
                      alt={post.authorName}
                      className="h-full w-full object-cover"
                    />
                  ) : post.authorKind === "pet" ? (
                    <PawPrint className="h-5 w-5 text-[#FF7A00]" />
                  ) : (
                    <Store className="h-5 w-5 text-[#5B1A7E]" />
                  )}
                </div>
              </div>
              <div>
                <p className="font-display text-base leading-none font-extrabold text-[#5B1A7E]">
                  {post.authorName}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#6E6A78]">
                  {formatDateTimeBR(post.createdAt)}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => toggleFollow(post)}
              className={`inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-bold cursor-pointer ${
                post.followedByMe
                  ? "bg-[#EFE6F7] text-[#5B1A7E]"
                  : "bg-brand-orange-gradient text-white"
              }`}
            >
              {post.followedByMe ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  Seguindo
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  Seguir
                </>
              )}
            </button>
          </div>

          {/* Mídia */}
          <div className="bg-[#1A0926]/5">
            {post.mediaType === "video" ? (
              <video
                src={post.mediaUrl}
                controls
                playsInline
                className="max-h-[540px] w-full object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.mediaUrl}
                alt={post.caption || post.authorName}
                loading="lazy"
                className="max-h-[540px] w-full object-cover"
              />
            )}
          </div>

          {/* Ações */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => toggleLike(post)}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3D0F57] transition-transform active:scale-125 cursor-pointer"
                >
                  <Heart
                    className={`h-6 w-6 ${
                      post.likedByMe
                        ? "fill-[#E5484D] text-[#E5484D]"
                        : "text-[#5B1A7E]"
                    }`}
                  />
                  <span>{post.likesCount}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openComments(post.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3D0F57] cursor-pointer"
                >
                  <MessageCircle className="h-6 w-6 text-[#5B1A7E]" />
                  <span>{post.commentsCount}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShare(post.id)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#5B1A7E] cursor-pointer"
                >
                  <Share2 className="h-5 w-5" />
                  {copiedId === post.id && (
                    <span className="text-[#22A861]">Link copiado!</span>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleSave(post)}
                  aria-label="Salvar postagem"
                  className="cursor-pointer"
                >
                  <Bookmark
                    className={`h-5 w-5 ${
                      post.savedByMe
                        ? "fill-[#FF7A00] text-[#FF7A00]"
                        : "text-[#5B1A7E]"
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setReportPostId(reportPostId === post.id ? null : post.id)
                  }
                  aria-label="Denunciar postagem"
                  className="text-[#6E6A78] hover:text-[#E5484D] cursor-pointer"
                >
                  <Flag className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Serviços e produtos marcados */}
            {(post.taggedServices.length > 0 ||
              post.taggedProducts.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {post.taggedServices.map((s) => (
                  <Link
                    key={s.id}
                    href={`/agendar/${s.providerId}?servico=${s.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3E0] px-3 py-1 text-xs font-bold text-[#FF7A00] hover:bg-[#FF7A00] hover:text-white"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    Agendar: {s.name}
                  </Link>
                ))}
                {post.taggedProducts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/loja/produto/${p.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Ver produto: {p.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Legenda */}
            {post.caption && (
              <p className="text-sm text-[#2B2B33]">
                <strong className="text-[#5B1A7E]">{post.authorName}</strong>{" "}
                {post.caption}
              </p>
            )}

            {/* Denúncia */}
            {reportPostId === post.id && (
              <div className="space-y-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/5 p-3">
                <input
                  type="text"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Motivo da denúncia (ex.: conteúdo impróprio, spam)..."
                  className="h-9 w-full rounded-xl border border-[#E5484D]/30 bg-white px-3 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setReportPostId(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => submitReport(post.id)}
                  >
                    Enviar denúncia
                  </Button>
                </div>
              </div>
            )}
            {reportSentId === post.id && (
              <p className="text-xs font-bold text-[#22A861]">
                Denúncia enviada para a moderação da AXPET. Obrigado!
              </p>
            )}

            {/* Comentários */}
            {openCommentsId === post.id && (
              <div className="space-y-3 border-t border-[#5B1A7E]/10 pt-3">
                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {(commentsMap[post.id] ?? []).length === 0 ? (
                    <p className="text-xs text-[#6E6A78]">
                      Seja o primeiro a comentar!
                    </p>
                  ) : (
                    (commentsMap[post.id] ?? []).map((c) => (
                      <div key={c.id} className="text-xs">
                        <strong className="text-[#5B1A7E]">
                          {c.authorName}:
                        </strong>{" "}
                        <span className="text-[#2B2B33]">{c.content}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Escreva um comentário..."
                    className="h-9 flex-1 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    loading={sendingComment}
                    onClick={() => submitComment(post)}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </article>

        {adItem && (
          <TrackedAdLink
            campaignId={adItem.campaignId}
            href={adItem.href}
            className="card-axpet flex items-center justify-between gap-4 border-2 border-[#FFB800]/50 bg-gradient-to-r from-[#FFFBF2] to-[#FBF8FD] p-4 transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#EFE6F7]">
                {adItem.providerLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={adItem.providerLogo}
                    alt={adItem.providerName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Store className="h-6 w-6 text-[#5B1A7E]" />
                )}
              </div>
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[10px] font-extrabold text-[#9A6B00]">
                  Patrocinado
                </span>
                <p className="truncate text-sm font-extrabold text-[#3D0F57]">
                  {adItem.providerName}
                </p>
                <p className="truncate text-xs font-semibold text-[#5B1A7E]">
                  {adItem.headline}
                </p>
              </div>
            </div>
            <span className="bg-brand-orange-gradient shrink-0 rounded-full px-4 py-2 text-xs font-extrabold text-white">
              Conferir
            </span>
          </TrackedAdLink>
        )}
          </div>
          );
        })
      )}
    </div>
  );
}

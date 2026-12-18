"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Film,
  Image as ImageIcon,
  Loader2,
  PawPrint,
  Plus,
  Sparkles,
  Store,
  Tag,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadCompressedImage } from "@/lib/image-upload";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface AuthorPetOption {
  id: string;
  name: string;
}

export interface AuthorProviderOption {
  id: string;
  business_name: string;
  services: { id: string; name: string }[];
  products: { id: string; name: string }[];
}

const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime", // .mov de iPhone
];

export function CreatePostForm({
  userId,
  pets,
  provider,
  storyDurationHours,
  initialKind,
}: {
  userId: string;
  pets: AuthorPetOption[];
  provider: AuthorProviderOption | null;
  storyDurationHours: number;
  initialKind?: "feed" | "story" | "reel";
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<"feed" | "story" | "reel">(
    initialKind ?? "feed"
  );

  const defaultAuthor = pets[0]
    ? `pet:${pets[0].id}`
    : provider
    ? `provider:${provider.id}`
    : "";
  const [authorKey, setAuthorKey] = useState(defaultAuthor);
  const [caption, setCaption] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [taggedServiceId, setTaggedServiceId] = useState("");
  const [taggedProductId, setTaggedProductId] = useState("");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isProviderAuthor = authorKey.startsWith("provider:");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);

    const isVideo = file.type.startsWith("video/");
    if (kind === "reel" && !isVideo) {
      setError("Reels aceitam apenas vídeos (MP4, MOV ou WebM).");
      return;
    }

    setUploading(true);
    try {
      if (isVideo) {
        if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) {
          throw new Error(
            "Formato de vídeo não suportado. Use MP4, MOV (iPhone) ou WebM."
          );
        }
        if (file.size > 50 * 1024 * 1024) {
          throw new Error("O vídeo deve ter no máximo 50 MB.");
        }
        const supabase = createClient();
        const ext =
          file.type === "video/webm"
            ? "webm"
            : file.type === "video/quicktime"
            ? "mov"
            : "mp4";
        const path = `${userId}/vid-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("social-media")
          .upload(path, file, { contentType: file.type, upsert: true });
        if (upErr) throw new Error("Erro ao enviar vídeo: " + upErr.message);
        const { data } = supabase.storage
          .from("social-media")
          .getPublicUrl(path);
        setMediaUrl(data.publicUrl);
        setMediaType("video");
      } else {
        const publicUrl = await uploadCompressedImage({
          file,
          bucket: "social-media",
          userId,
          prefix: kind,
          maxWidth: 1200,
        });
        setMediaUrl(publicUrl);
        setMediaType("image");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar mídia.");
    } finally {
      setUploading(false);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!authorKey) {
      setError("Cadastre um pet ou perfil profissional antes de publicar.");
      return;
    }
    if (!mediaUrl) {
      setError("Escolha uma foto ou vídeo da sua galeria antes de publicar.");
      return;
    }

    const petId = authorKey.startsWith("pet:") ? authorKey.slice(4) : null;
    const providerId = authorKey.startsWith("provider:")
      ? authorKey.slice(9)
      : null;

    setSaving(true);
    try {
      const supabase = createClient();

      if (kind === "story") {
        const expiresAt =
          storyDurationHours > 0
            ? new Date(
                Date.now() + storyDurationHours * 3600 * 1000
              ).toISOString()
            : null;

        const { error: stErr } = await supabase.from("stories").insert({
          author_user_id: userId,
          pet_id: petId,
          provider_id: providerId,
          media_url: mediaUrl,
          media_type: mediaType,
          caption: caption.trim(),
          expires_at: expiresAt,
        });

        if (stErr) {
          setError("Erro ao publicar story: " + stErr.message);
          setSaving(false);
          return;
        }

        router.push("/feed");
        router.refresh();
        return;
      }

      const { data: post, error: postErr } = await supabase
        .from("posts")
        .insert({
          author_user_id: userId,
          pet_id: petId,
          provider_id: providerId,
          post_type: kind === "reel" ? "reel" : "feed",
          caption: caption.trim(),
          media_urls: [mediaUrl],
          media_type: mediaType,
        })
        .select("id")
        .single();

      if (postErr || !post) {
        setError("Erro ao publicar: " + (postErr?.message ?? ""));
        setSaving(false);
        return;
      }

      const tags: {
        post_id: string;
        service_id?: string;
        product_id?: string;
      }[] = [];
      if (isProviderAuthor && taggedServiceId) {
        tags.push({ post_id: post.id, service_id: taggedServiceId });
      }
      if (isProviderAuthor && taggedProductId) {
        tags.push({ post_id: post.id, product_id: taggedProductId });
      }
      if (tags.length > 0) {
        await supabase.from("post_tags").insert(tags);
      }

      router.push(kind === "reel" ? "/reels" : "/feed");
      router.refresh();
    } catch {
      setError("Erro de conexão ao publicar.");
      setSaving(false);
    }
  }

  if (!authorKey) {
    return (
      <div className="card-axpet p-8 text-center">
        <PawPrint className="mx-auto h-10 w-10 text-[#FF7A00]" />
        <h2 className="font-display mt-3 text-2xl font-extrabold text-[#5B1A7E]">
          Cadastre um pet para começar a postar!
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Na AXPET, as postagens são feitas em nome do seu pet ou da sua
          empresa.
        </p>
        <Link
          href="/perfil/pets/novo"
          className="bg-brand-orange-gradient mt-5 inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
        >
          Cadastrar meu pet
        </Link>
      </div>
    );
  }

  const isVertical = kind === "story" || kind === "reel";

  return (
    <form onSubmit={handlePublish} className="space-y-5">
      {/* Estúdio visual estilo Instagram */}
      <div className="overflow-hidden rounded-[2rem] bg-[#16081F] text-white shadow-xl">
        {/* Topo estilo Instagram */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <Link
            href="/feed"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Cancelar"
          >
            <X className="h-4 w-4" />
          </Link>
          <span className="font-display text-sm font-extrabold tracking-wide">
            {kind === "feed"
              ? "Nova Publicação"
              : kind === "story"
              ? `Novo Story (${storyDurationHours > 0 ? `${storyDurationHours}h` : "fixo"})`
              : "Novo Reel"}
          </span>
          <button
            type="submit"
            disabled={saving || uploading || !mediaUrl}
            className="rounded-full bg-[#FF7A00] px-4 py-1.5 text-xs font-extrabold text-white disabled:opacity-40 cursor-pointer"
          >
            {saving ? "Enviando..." : "Publicar"}
          </button>
        </div>

        {/* Palco de Pré-visualização (1:1 para Post, 9:16 para Story/Reel) */}
        <div className="relative flex flex-col items-center justify-center p-4">
          <div
            className={cn(
              "relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black/50",
              isVertical
                ? "aspect-[9/16] max-h-[420px] max-w-[260px]"
                : "aspect-square max-h-[380px] max-w-[380px]"
            )}
          >
            {uploading ? (
              <div className="flex flex-col items-center gap-2 text-center p-4">
                <Loader2 className="h-9 w-9 animate-spin text-[#FFB800]" />
                <p className="text-xs font-bold text-white/90">
                  Enviando mídia para a AXPET...
                </p>
              </div>
            ) : mediaUrl ? (
              <>
                {mediaType === "video" ? (
                  <video
                    src={mediaUrl}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={mediaUrl}
                    alt="Prévia"
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-black cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-[#FFB800]" />
                  Trocar mídia
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center transition-colors hover:bg-white/5 cursor-pointer"
              >
                <span className="bg-brand-orange-gradient flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg">
                  <Plus className="h-8 w-8" />
                </span>
                <div>
                  <p className="font-display text-base font-extrabold text-white">
                    Abrir Galeria / Câmera
                  </p>
                  <p className="mt-1 text-xs text-white/70">
                    {kind === "reel"
                      ? "Selecione um vídeo vertical (MP4, MOV ou WebM até 50 MB)"
                      : "Selecione foto ou vídeo da sua galeria (vídeos até 50 MB)"}
                  </p>
                </div>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept={
              kind === "reel"
                ? "video/mp4,video/webm,video/quicktime"
                : "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
            }
            className="hidden"
            disabled={uploading}
            onChange={handleFileChange}
          />
        </div>

        {/* Barra inferior estilo Instagram: PUBLICAÇÃO | STORY | REEL */}
        <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-black/40 px-4 py-3">
          {[
            { id: "feed", label: "PUBLICAÇÃO", icon: ImageIcon },
            { id: "story", label: "STORY", icon: Sparkles },
            { id: "reel", label: "REEL", icon: Film },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = kind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  const next = opt.id as "feed" | "story" | "reel";
                  setKind(next);
                  if (next === "reel" && mediaType === "image") {
                    setMediaUrl(null);
                  }
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-extrabold tracking-wider transition-all cursor-pointer",
                  active
                    ? "bg-white text-[#3D0F57] shadow-sm"
                    : "text-white/65 hover:text-white"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Detalhes da publicação (quem posta, legenda e marcações) */}
      <div className="card-axpet space-y-4 p-5">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#3D0F57]">
            Publicar como:
          </label>
          <div className="flex flex-wrap gap-2">
            {pets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setAuthorKey(`pet:${p.id}`)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 text-xs font-bold cursor-pointer",
                  authorKey === `pet:${p.id}`
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                )}
              >
                <PawPrint className="h-3.5 w-3.5 text-[#FF7A00]" />
                {p.name}
              </button>
            ))}
            {provider && (
              <button
                type="button"
                onClick={() => setAuthorKey(`provider:${provider.id}`)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 text-xs font-bold cursor-pointer",
                  authorKey === `provider:${provider.id}`
                    ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                    : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
                )}
              >
                <Store className="h-3.5 w-3.5 text-[#5B1A7E]" />
                {provider.business_name}
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            Legenda
          </label>
          <textarea
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Escreva uma legenda fofa para a comunidade pet..."
            className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        {isProviderAuthor && provider && kind !== "story" && (
          <div className="space-y-3 rounded-2xl bg-[#EFE6F7]/50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#5B1A7E]">
              <Tag className="h-4 w-4 text-[#FF7A00]" />
              Marcar serviço ou produto nesta postagem (opcional)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {provider.services.length > 0 && (
                <select
                  value={taggedServiceId}
                  onChange={(e) => setTaggedServiceId(e.target.value)}
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-semibold"
                >
                  <option value="">Nenhum serviço marcado</option>
                  {provider.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      Serviço: {s.name}
                    </option>
                  ))}
                </select>
              )}
              {provider.products.length > 0 && (
                <select
                  value={taggedProductId}
                  onChange={(e) => setTaggedProductId(e.target.value)}
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-semibold"
                >
                  <option value="">Nenhum produto marcado</option>
                  {provider.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      Produto: {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={saving}
          disabled={uploading || !mediaUrl}
        >
          Publicar agora
        </Button>
      </div>
    </form>
  );
}

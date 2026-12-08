"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Camera,
  Film,
  Image as ImageIcon,
  PawPrint,
  Sparkles,
  Store,
  Tag,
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
  const [kind, setKind] = useState<"feed" | "story" | "reel">(
    initialKind ?? "feed"
  );

  // Quem está postando: "pet:<id>" ou "provider:<id>"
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
      setError("Reels aceitam apenas vídeos (MP4 ou WebM).");
      return;
    }

    setUploading(true);
    try {
      if (isVideo) {
        if (!["video/mp4", "video/webm"].includes(file.type)) {
          throw new Error("Formato de vídeo não suportado. Use MP4 ou WebM.");
        }
        if (file.size > 50 * 1024 * 1024) {
          throw new Error("O vídeo deve ter no máximo 50 MB.");
        }
        const supabase = createClient();
        const ext = file.type === "video/webm" ? "webm" : "mp4";
        const path = `${userId}/vid-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("social-media")
          .upload(path, file, { contentType: file.type, upsert: true });
        if (upErr) throw new Error("Erro ao enviar vídeo: " + upErr.message);
        const { data } = supabase.storage.from("social-media").getPublicUrl(path);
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
      setError("Envie uma foto ou vídeo antes de publicar.");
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

      // Marcações de serviço ou produto (empresas/profissionais)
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

  return (
    <form onSubmit={handlePublish} className="card-axpet space-y-5 p-6 sm:p-8">
      {/* Tipo de publicação */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: "feed", label: "Post Feed", icon: ImageIcon },
          {
            id: "story",
            label: `Story (${storyDurationHours > 0 ? `${storyDurationHours}h` : "fixo"})`,
            icon: Sparkles,
          },
          { id: "reel", label: "Reel (Vídeo)", icon: Film },
        ].map((opt) => {
          const Icon = opt.icon;
          const active = kind === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setKind(opt.id as "feed" | "story" | "reel");
                setMediaUrl(null);
              }}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl border-2 p-3 text-xs font-bold cursor-pointer",
                active
                  ? "border-[#FF7A00] bg-[#FFF7EE] text-[#5B1A7E]"
                  : "border-[#5B1A7E]/15 bg-white text-[#6E6A78]"
              )}
            >
              <Icon className="h-5 w-5 text-[#FF7A00]" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Publicar em nome de */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-[#3D0F57]">
          Publicar em nome de:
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

      {/* Upload da mídia */}
      <div>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#5B1A7E]/25 bg-[#FBF8FD] p-6 text-center hover:border-[#FF7A00]">
          {mediaUrl ? (
            mediaType === "video" ? (
              <video
                src={mediaUrl}
                controls
                className="max-h-72 rounded-xl"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaUrl}
                alt="Prévia"
                className="max-h-72 rounded-xl object-contain"
              />
            )
          ) : (
            <>
              <Camera className="h-8 w-8 text-[#FF7A00]" />
              <span className="text-sm font-bold text-[#5B1A7E]">
                {uploading
                  ? "Enviando mídia..."
                  : kind === "reel"
                  ? "Selecionar vídeo vertical (MP4/WebM até 50MB)"
                  : "Selecionar foto ou vídeo"}
              </span>
            </>
          )}
          <input
            type="file"
            accept={
              kind === "reel"
                ? "video/mp4,video/webm"
                : "image/jpeg,image/png,image/webp,video/mp4,video/webm"
            }
            className="hidden"
            disabled={uploading}
            onChange={handleFileChange}
          />
        </label>
      </div>

      {/* Legenda */}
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

      {/* Marcação de serviço/produto (para empresas/profissionais) */}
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
    </form>
  );
}

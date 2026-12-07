"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadCompressedImage } from "@/lib/image-upload";
import { Button } from "@/components/ui/Button";

export interface AdminBannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export function BannersManager({
  adminUserId,
  initialBanners,
}: {
  adminUserId: string;
  initialBanners: AdminBannerRow[];
}) {
  const router = useRouter();
  const [banners, setBanners] = useState(initialBanners);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("/servicos");
  const [sortOrder, setSortOrder] = useState("1");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const publicUrl = await uploadCompressedImage({
        file,
        bucket: "banners",
        userId: adminUserId,
        prefix: "banner",
        maxWidth: 1400,
      });
      setImageUrl(publicUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar banner.");
    } finally {
      setUploading(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (title.trim().length < 2) {
      setError("Informe o título do banner.");
      return;
    }
    if (!imageUrl.trim()) {
      setError("Envie uma imagem ou informe a URL da imagem do banner.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data: created, error: insErr } = await supabase
        .from("home_banners")
        .insert({
          title: title.trim(),
          subtitle: subtitle.trim(),
          image_url: imageUrl.trim(),
          link_url: linkUrl.trim() || "/servicos",
          sort_order: Number(sortOrder) || 0,
          is_active: true,
        })
        .select("id, title, subtitle, image_url, link_url, sort_order, is_active")
        .single();

      if (insErr || !created) {
        setError("Erro ao salvar banner: " + (insErr?.message ?? ""));
        return;
      }

      setBanners((prev) =>
        [...prev, created as AdminBannerRow].sort(
          (a, b) => a.sort_order - b.sort_order
        )
      );
      setTitle("");
      setSubtitle("");
      setImageUrl("");
      setSuccess("Banner adicionado à Home!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(b: AdminBannerRow) {
    setBusyId(b.id);
    try {
      const supabase = createClient();
      await supabase
        .from("home_banners")
        .update({ is_active: !b.is_active })
        .eq("id", b.id);
      setBanners((prev) =>
        prev.map((item) =>
          item.id === b.id ? { ...item, is_active: !item.is_active } : item
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      const supabase = createClient();
      await supabase.from("home_banners").delete().eq("id", id);
      setBanners((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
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

      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Plus className="h-5 w-5 text-[#FF7A00]" />
          Adicionar banner na Home
        </h2>

        <form onSubmit={handleAdd} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Título *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Semana do Banho & Tosa"
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Subtítulo
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Agende com os melhores profissionais da sua região"
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Imagem do banner * (envie ou cole URL)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 flex-1 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#EFE6F7] px-3.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
                  <Camera className="h-4 w-4" />
                  {uploading ? "Enviando..." : "Upload"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={handleUploadImage}
                  />
                </label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Link
                </label>
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Ordem
                </label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
              </div>
            </div>
          </div>

          <Button type="submit" loading={saving} disabled={uploading}>
            <Plus className="h-4 w-4" />
            Salvar banner
          </Button>
        </form>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {banners.map((b) => (
          <div
            key={b.id}
            className={`card-axpet overflow-hidden ${
              b.is_active ? "" : "opacity-60"
            }`}
          >
            <div className="relative h-36 bg-[#EFE6F7]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.image_url}
                alt={b.title}
                className="h-full w-full object-cover"
              />
              <span className="absolute top-2 left-2 rounded-full bg-[#3D0F57]/85 px-2.5 py-0.5 text-[11px] font-bold text-white">
                Ordem #{b.sort_order} • {b.is_active ? "Ativo" : "Inativo"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 p-4">
              <div className="min-w-0">
                <p className="font-display truncate text-base font-extrabold text-[#5B1A7E]">
                  {b.title}
                </p>
                <p className="truncate text-xs text-[#6E6A78]">
                  Link: {b.link_url || "/servicos"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  loading={busyId === b.id}
                  onClick={() => handleToggle(b)}
                >
                  <Power className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  loading={busyId === b.id}
                  onClick={() => handleDelete(b.id)}
                  className="text-[#E5484D] hover:bg-[#E5484D]/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

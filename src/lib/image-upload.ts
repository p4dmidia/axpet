"use client";

import { createClient } from "@/lib/supabase/client";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_INPUT_BYTES = 12 * 1024 * 1024; // 12MB antes de comprimir

async function compressImage(
  file: File,
  maxWidth: number,
  quality = 0.82
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Não foi possível processar a imagem no navegador."));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Falha ao comprimir imagem."));
            return;
          }
          resolve(blob);
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Arquivo de imagem inválido ou corrompido."));
    };

    img.src = objectUrl;
  });
}

export async function uploadCompressedImage({
  file,
  bucket,
  userId,
  prefix,
  maxWidth = 1080,
}: {
  file: File;
  bucket: "avatars" | "pets" | "providers" | "products" | "social-media" | "banners";
  userId: string;
  prefix: string;
  maxWidth?: number;
}): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Formato não suportado. Envie uma imagem JPG, PNG ou WebP.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("A imagem é muito grande (máximo 12 MB).");
  }

  const compressed = await compressImage(file, maxWidth, 0.82);
  const fileName = `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.webp`;
  const path = `${userId}/${fileName}`;

  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).upload(path, compressed, {
    contentType: "image/webp",
    upsert: true,
  });

  if (error) {
    throw new Error("Erro ao enviar foto: " + error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadProcessedBlob({
  blob,
  bucket,
  userId,
  prefix,
}: {
  blob: Blob;
  bucket: "avatars" | "pets" | "providers" | "products" | "social-media" | "banners";
  userId: string;
  prefix: string;
}): Promise<string> {
  const fileName = `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.webp`;
  const path = `${userId}/${fileName}`;

  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: "image/webp",
    upsert: true,
  });

  if (error) {
    throw new Error("Erro ao enviar foto: " + error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

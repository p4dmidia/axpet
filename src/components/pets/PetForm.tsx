"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, Camera, Move, PawPrint, Save, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadProcessedBlob } from "@/lib/image-upload";
import { computeAgeLabel } from "@/lib/pet-labels";
import { Button } from "@/components/ui/Button";
import { ImagePositionModal } from "@/components/ui/ImagePositionModal";

export interface PetFormData {
  id?: string;
  name: string;
  species: "dog" | "cat" | "other";
  breed: string;
  birth_date: string;
  age_label: string;
  size: "small" | "medium" | "large" | "giant";
  sex: "male" | "female";
  bio: string;
  health_notes?: string;
  avatar_url: string | null;
  cover_url: string | null;
}

export function PetForm({
  userId,
  initialData,
  canDelete = true,
}: {
  userId: string;
  initialData?: PetFormData;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [name, setName] = useState(initialData?.name ?? "");
  const [species, setSpecies] = useState<"dog" | "cat" | "other">(
    initialData?.species ?? "dog"
  );
  const [breed, setBreed] = useState(initialData?.breed ?? "");
  const [birthDate, setBirthDate] = useState(initialData?.birth_date ?? "");
  const [ageLabel, setAgeLabel] = useState(initialData?.age_label ?? "");
  const [size, setSize] = useState<"small" | "medium" | "large" | "giant">(
    initialData?.size ?? "medium"
  );
  const [sex, setSex] = useState<"male" | "female">(initialData?.sex ?? "male");
  const [bio, setBio] = useState(initialData?.bio ?? "");
  const [healthNotes, setHealthNotes] = useState(
    initialData?.health_notes ?? ""
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialData?.avatar_url ?? null
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(
    initialData?.cover_url ?? null
  );

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [cropTarget, setCropTarget] = useState<{
    kind: "avatar" | "cover";
    src: string;
    isObjectUrl: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function closeCropModal() {
    if (cropTarget?.isObjectUrl) {
      URL.revokeObjectURL(cropTarget.src);
    }
    setCropTarget(null);
  }

  function handleFileChange(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "cover"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Formato não suportado. Envie uma imagem JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError("A imagem é muito grande (máximo 12 MB).");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setCropTarget({ kind, src: objectUrl, isObjectUrl: true });
  }

  async function handleConfirmCrop(blob: Blob) {
    if (!cropTarget) return;
    const { kind } = cropTarget;
    if (kind === "avatar") setUploadingAvatar(true);
    else setUploadingCover(true);
    setError(null);

    try {
      const publicUrl = await uploadProcessedBlob({
        blob,
        bucket: "pets",
        userId,
        prefix: kind,
      });
      if (kind === "avatar") setAvatarUrl(publicUrl);
      else setCoverUrl(publicUrl);
      closeCropModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar foto.");
    } finally {
      if (kind === "avatar") setUploadingAvatar(false);
      else setUploadingCover(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Informe o nome do pet (mínimo 2 letras).");
      return;
    }
    if (!birthDate) {
      setError("Informe a data de nascimento do pet (campo obrigatório).");
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (birthDate > todayStr) {
      setError("A data de nascimento não pode ser uma data futura.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const computedAge = ageLabel.trim() || computeAgeLabel(birthDate);
      const payload = {
        tutor_id: userId,
        name: name.trim(),
        species,
        breed: breed.trim(),
        birth_date: birthDate,
        age_label: computedAge,
        size,
        sex,
        bio: bio.trim(),
        health_notes: healthNotes.trim(),
        avatar_url: avatarUrl,
        cover_url: coverUrl,
        updated_at: new Date().toISOString(),
      };

      if (isEditing && initialData?.id) {
        const updatePayload = {
          name: payload.name,
          species: payload.species,
          breed: payload.breed,
          birth_date: payload.birth_date,
          age_label: payload.age_label,
          size: payload.size,
          sex: payload.sex,
          bio: payload.bio,
          health_notes: payload.health_notes,
          avatar_url: payload.avatar_url,
          cover_url: payload.cover_url,
          updated_at: payload.updated_at,
        };
        const { error: updateErr } = await supabase
          .from("pets")
          .update(updatePayload)
          .eq("id", initialData.id);

        if (updateErr) {
          setError("Erro ao atualizar pet: " + updateErr.message);
          setSaving(false);
          return;
        }
        router.push(`/pet/${initialData.id}`);
        router.refresh();
        return;
      }

      const { data: created, error: insertErr } = await supabase
        .from("pets")
        .insert(payload)
        .select("id")
        .single();

      if (insertErr || !created) {
        setError("Erro ao cadastrar pet: " + (insertErr?.message ?? ""));
        setSaving(false);
        return;
      }

      router.push(`/pet/${created.id}`);
      router.refresh();
    } catch {
      setError("Erro de conexão ao salvar o pet.");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialData?.id) return;
    setDeleting(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from("pets")
        .delete()
        .eq("id", initialData.id)
        .eq("tutor_id", userId);

      if (delErr) {
        setError("Não foi possível excluir o pet: " + delErr.message);
        setDeleting(false);
        return;
      }

      router.push("/perfil/pets");
      router.refresh();
    } catch {
      setError("Erro de conexão ao excluir o pet.");
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Foto de capa e avatar */}
      <div className="space-y-4">
        <div className="relative h-36 overflow-hidden rounded-2xl border border-[#5B1A7E]/15 bg-[#EFE6F7] sm:h-44">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt="Capa do pet"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-bold text-[#5B1A7E]/60">
              Foto de capa do perfil (opcional)
            </div>
          )}
          <div className="absolute right-3 bottom-3 flex items-center gap-2">
            {coverUrl && (
              <button
                type="button"
                onClick={() =>
                  setCropTarget({
                    kind: "cover",
                    src: coverUrl,
                    isObjectUrl: false,
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-[#5B1A7E] shadow-sm hover:bg-white"
              >
                <Move className="h-3.5 w-3.5 text-[#FF7A00]" />
                Reposicionar
              </button>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-bold text-[#5B1A7E] shadow-sm hover:bg-white">
              <Camera className="h-3.5 w-3.5 text-[#FF7A00]" />
              {uploadingCover ? "Enviando..." : "Alterar capa"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploadingCover}
                onChange={(e) => handleFileChange(e, "cover")}
              />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="story-ring rounded-full p-0.5">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="Foto do pet"
                  className="h-full w-full object-cover"
                />
              ) : (
                <PawPrint className="h-8 w-8 text-[#FF7A00]" />
              )}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EFE6F7] px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
                <Camera className="h-4 w-4" />
                {uploadingAvatar ? "Enviando..." : "Foto de perfil do pet"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingAvatar}
                  onChange={(e) => handleFileChange(e, "avatar")}
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setCropTarget({
                      kind: "avatar",
                      src: avatarUrl,
                      isObjectUrl: false,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5B1A7E]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
                >
                  <Move className="h-3.5 w-3.5 text-[#FF7A00]" />
                  Reposicionar
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6E6A78]">
              JPG, PNG ou WebP. Você pode arrastar e dar zoom antes de salvar.
            </p>
          </div>
        </div>
      </div>

      {cropTarget && (
        <ImagePositionModal
          imageSrc={cropTarget.src}
          shape={cropTarget.kind === "avatar" ? "circle" : "cover"}
          title={
            cropTarget.kind === "avatar"
              ? "Ajustar foto de perfil"
              : "Ajustar foto de capa"
          }
          onCancel={closeCropModal}
          onConfirm={handleConfirmCrop}
        />
      )}

      {/* Campos do pet */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Nome do pet *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Thor"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Espécie *
          </label>
          <select
            value={species}
            onChange={(e) =>
              setSpecies(e.target.value as "dog" | "cat" | "other")
            }
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          >
            <option value="dog">Cachorro</option>
            <option value="cat">Gato</option>
            <option value="other">Outro pet</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Raça
          </label>
          <input
            type="text"
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            placeholder="Ex.: Golden Retriever, SRD"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Porte *
          </label>
          <select
            value={size}
            onChange={(e) =>
              setSize(e.target.value as "small" | "medium" | "large" | "giant")
            }
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          >
            <option value="small">Pequeno</option>
            <option value="medium">Médio</option>
            <option value="large">Grande</option>
            <option value="giant">Gigante</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Sexo *
          </label>
          <select
            value={sex}
            onChange={(e) => setSex(e.target.value as "male" | "female")}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          >
            <option value="male">Macho</option>
            <option value="female">Fêmea</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Data de nascimento *
          </label>
          <input
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            value={birthDate}
            onChange={(e) => {
              const nextDate = e.target.value;
              setBirthDate(nextDate);
              if (!ageLabel.trim() && nextDate) {
                setAgeLabel(computeAgeLabel(nextDate));
              }
            }}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-[#6E6A78]">
            Obrigatória para ajudar veterinários e especialistas no atendimento.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Idade (como aparece no perfil)
          </label>
          <input
            type="text"
            value={ageLabel}
            onChange={(e) => setAgeLabel(e.target.value)}
            placeholder="Calculada automaticamente pela data"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
          Bio do pet (pública)
        </label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Conte o que ele ama fazer, personalidade, brincadeiras favoritas..."
          className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
        />
      </div>

      <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
        <label className="mb-1 block text-sm font-bold text-[#5B1A7E]">
          Informações relevantes para especialistas (privado)
        </label>
        <p className="mb-2 text-xs text-[#6E6A78]">
          Visível apenas para você e para os profissionais/clínicas durante o
          atendimento (ex.: doenças crônicas, alergias graves, medo de secador,
          temperamento com outros pets, restrições alimentares).
        </p>
        <textarea
          rows={3}
          value={healthNotes}
          onChange={(e) => setHealthNotes(e.target.value)}
          placeholder="Ex.: Alérgico a frango; fica agitado com barulho de secador; toma medicação contínua para o coração..."
          className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-white p-3.5 text-sm focus:border-[#FF7A00] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button
          type="submit"
          size="lg"
          loading={saving}
          disabled={uploadingAvatar || uploadingCover || deleting}
        >
          <Save className="h-4 w-4" />
          {isEditing ? "Salvar alterações do pet" : "Cadastrar pet"}
        </Button>

        {isEditing && canDelete && !confirmDelete && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setConfirmDelete(true)}
            className="text-[#E5484D] hover:bg-[#E5484D]/10"
          >
            <Trash2 className="h-4 w-4" />
            Excluir pet
          </Button>
        )}

        {isEditing && canDelete && confirmDelete && (
          <div className="flex items-center gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 px-3 py-2">
            <span className="text-xs font-bold text-[#E5484D]">
              Confirmar exclusão?
            </span>
            <Button
              type="button"
              variant="danger"
              size="sm"
              loading={deleting}
              onClick={handleDelete}
            >
              Sim, excluir
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(false)}
            >
              Cancelar
            </Button>
          </div>
        )}
      </div>
    </form>
  );
}

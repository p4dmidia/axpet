"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Move,
  Plus,
  Save,
  Store,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  uploadCompressedImage,
  uploadProcessedBlob,
} from "@/lib/image-upload";
import { onlyDigits } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { ImagePositionModal } from "@/components/ui/ImagePositionModal";
import type { FullProvider } from "@/lib/provider-auth";

export function ProviderProfileEditor({
  userId,
  provider,
}: {
  userId: string;
  provider: FullProvider;
}) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState(provider.business_name);
  const [description, setDescription] = useState(provider.description ?? "");
  const [phone, setPhone] = useState(provider.phone ?? "");
  const [zip, setZip] = useState(provider.address_zip ?? "");
  const [street, setStreet] = useState(provider.address_street ?? "");
  const [number, setNumber] = useState(provider.address_number ?? "");
  const [complement, setComplement] = useState(provider.address_complement ?? "");
  const [neighborhood, setNeighborhood] = useState(
    provider.address_neighborhood ?? ""
  );
  const [city, setCity] = useState(provider.address_city ?? "");
  const [stateUf, setStateUf] = useState(provider.address_state ?? "");
  const [servesAtHome, setServesAtHome] = useState(provider.serves_at_home);
  const [offersPickup, setOffersPickup] = useState(provider.offers_pickup);
  const [offersLocalDelivery, setOffersLocalDelivery] = useState(
    provider.offers_local_delivery
  );
  const [deliveryFee, setDeliveryFee] = useState(
    String(provider.local_delivery_fee ?? 0)
  );
  const [freeShippingMin, setFreeShippingMin] = useState(
    String(provider.free_shipping_min_order ?? 0)
  );
  const [offersExpress, setOffersExpress] = useState(
    Boolean(provider.offers_express_delivery)
  );
  const [expressFee, setExpressFee] = useState(
    String(provider.express_delivery_fee ?? 0)
  );
  const [loyaltyMode, setLoyaltyMode] = useState<
    "none" | "points" | "cashback" | "both"
  >(provider.loyalty_mode ?? "none");
  const [cashbackPercent, setCashbackPercent] = useState(
    String(provider.cashback_percent ?? 0)
  );
  const [pointsPerBrl, setPointsPerBrl] = useState(
    String(provider.points_per_brl ?? 0)
  );
  const [clubDiscountPercent, setClubDiscountPercent] = useState(
    String(provider.club_discount_percent ?? 0)
  );

  const [logoUrl, setLogoUrl] = useState<string | null>(provider.logo_url);
  const [coverUrl, setCoverUrl] = useState<string | null>(provider.cover_url);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    provider.gallery_urls ?? []
  );

  const [cropTarget, setCropTarget] = useState<{
    kind: "logo" | "cover";
    src: string;
    isObjectUrl: boolean;
  } | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function closeCrop() {
    if (cropTarget?.isObjectUrl) URL.revokeObjectURL(cropTarget.src);
    setCropTarget(null);
  }

  function handleSelectImage(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "logo" | "cover"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setCropTarget({ kind, src: objectUrl, isObjectUrl: true });
  }

  async function handleConfirmCrop(blob: Blob) {
    if (!cropTarget) return;
    setError(null);
    setSuccess(null);
    try {
      const publicUrl = await uploadProcessedBlob({
        blob,
        bucket: "providers",
        userId,
        prefix: cropTarget.kind,
      });

      const field = cropTarget.kind === "logo" ? "logo_url" : "cover_url";
      const supabase = createClient();
      const { error: dbErr } = await supabase
        .from("providers")
        .update({ [field]: publicUrl, updated_at: new Date().toISOString() })
        .eq("id", provider.id)
        .eq("user_id", userId);

      if (dbErr) {
        setError("Foto enviada, mas erro ao salvar na página: " + dbErr.message);
        return;
      }

      if (cropTarget.kind === "logo") setLogoUrl(publicUrl);
      else setCoverUrl(publicUrl);
      setSuccess(
        cropTarget.kind === "logo"
          ? "Logo atualizada e salva na página pública!"
          : "Capa atualizada e salva na página pública!"
      );
      closeCrop();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar foto.");
    }
  }

  async function handleAddGalleryPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingGallery(true);
    setError(null);
    setSuccess(null);
    try {
      const publicUrl = await uploadCompressedImage({
        file,
        bucket: "providers",
        userId,
        prefix: "gallery",
        maxWidth: 1080,
      });
      const updatedGallery = [...galleryUrls, publicUrl];
      const supabase = createClient();
      const { error: dbErr } = await supabase
        .from("providers")
        .update({
          gallery_urls: updatedGallery,
          updated_at: new Date().toISOString(),
        })
        .eq("id", provider.id)
        .eq("user_id", userId);

      if (dbErr) {
        setError("Erro ao salvar foto na galeria: " + dbErr.message);
      } else {
        setGalleryUrls(updatedGallery);
        setSuccess("Foto adicionada à galeria!");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar foto.");
    } finally {
      setUploadingGallery(false);
    }
  }

  async function handleZipBlur() {
    const clean = onlyDigits(zip);
    if (clean.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setStreet(data.logradouro || "");
        setNeighborhood(data.bairro || "");
        setCity(data.localidade || "");
        setStateUf(data.uf || "");
      }
    } catch {
      // ignora erro de rede
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (businessName.trim().length < 2) {
      setError("Informe o nome comercial.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("providers")
        .update({
          business_name: businessName.trim(),
          description: description.trim(),
          phone: phone.trim(),
          whatsapp: onlyDigits(phone),
          address_zip: onlyDigits(zip),
          address_street: street.trim(),
          address_number: number.trim(),
          address_complement: complement.trim() || null,
          address_neighborhood: neighborhood.trim(),
          address_city: city.trim(),
          address_state: stateUf.trim().toUpperCase(),
          serves_at_home: servesAtHome,
          offers_pickup: offersPickup,
          offers_local_delivery: offersLocalDelivery,
          local_delivery_fee: Math.max(0, Number(deliveryFee.replace(",", ".")) || 0),
          free_shipping_min_order: Math.max(
            0,
            Number(freeShippingMin.replace(",", ".")) || 0
          ),
          offers_express_delivery: offersExpress,
          express_delivery_fee: Math.max(
            0,
            Number(expressFee.replace(",", ".")) || 0
          ),
          loyalty_mode: loyaltyMode,
          cashback_percent: Math.min(
            30,
            Math.max(0, Number(cashbackPercent.replace(",", ".")) || 0)
          ),
          points_per_brl: Math.min(
            100,
            Math.max(0, Number(pointsPerBrl.replace(",", ".")) || 0)
          ),
          club_discount_percent: Math.min(
            50,
            Math.max(0, Number(clubDiscountPercent.replace(",", ".")) || 0)
          ),
          logo_url: logoUrl,
          cover_url: coverUrl,
          gallery_urls: galleryUrls,
          updated_at: new Date().toISOString(),
        })
        .eq("id", provider.id)
        .eq("user_id", userId);

      if (updErr) {
        setError("Erro ao salvar página: " + updErr.message);
        setSaving(false);
        return;
      }

      setSuccess("Página atualizada com sucesso!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao salvar alterações.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="card-axpet space-y-6 p-6">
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

      {/* Capa e Logo */}
      <div className="space-y-4">
        <div className="relative h-36 overflow-hidden rounded-2xl border border-[#5B1A7E]/15 bg-[#EFE6F7] sm:h-44">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt="Capa da página"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-bold text-[#5B1A7E]/60">
              Foto de capa da sua página
            </div>
          )}
          <div className="absolute right-3 bottom-3 flex gap-2">
            {coverUrl && (
              <button
                type="button"
                onClick={() =>
                  setCropTarget({ kind: "cover", src: coverUrl, isObjectUrl: false })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-[#5B1A7E] shadow-sm"
              >
                <Move className="h-3.5 w-3.5 text-[#FF7A00]" />
                Reposicionar
              </button>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-bold text-[#5B1A7E] shadow-sm">
              <Camera className="h-3.5 w-3.5 text-[#FF7A00]" />
              Alterar capa
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleSelectImage(e, "cover")}
              />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="story-ring rounded-full p-0.5">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-8 w-8 text-[#FF7A00]" />
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
              <Camera className="h-4 w-4" />
              Alterar logo / foto
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleSelectImage(e, "logo")}
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                onClick={() =>
                  setCropTarget({ kind: "logo", src: logoUrl, isObjectUrl: false })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5B1A7E]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#5B1A7E]"
              >
                <Move className="h-3.5 w-3.5 text-[#FF7A00]" />
                Reposicionar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dados básicos */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Nome da página *
          </label>
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Telefone / WhatsApp
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
          Descrição
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
        />
      </div>

      {/* Endereço */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            CEP
          </label>
          <input
            type="text"
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            onBlur={handleZipBlur}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Rua
          </label>
          <input
            type="text"
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Número
          </label>
          <input
            type="text"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Bairro
          </label>
          <input
            type="text"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Cidade
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            UF
          </label>
          <input
            type="text"
            maxLength={2}
            value={stateUf}
            onChange={(e) => setStateUf(e.target.value.toUpperCase())}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm uppercase"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Complemento
          </label>
          <input
            type="text"
            value={complement}
            onChange={(e) => setComplement(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
          />
        </div>
      </div>

      {/* Opções de atendimento e entrega */}
      <div className="flex flex-wrap gap-3">
        <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
          <input
            type="checkbox"
            checked={servesAtHome}
            onChange={(e) => setServesAtHome(e.target.checked)}
            className="h-4 w-4 accent-[#FF7A00]"
          />
          Atende em domicílio
        </label>

        {provider.type === "company" && (
          <>
            <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={offersPickup}
                onChange={(e) => setOffersPickup(e.target.checked)}
                className="h-4 w-4 accent-[#FF7A00]"
              />
              Retirada na loja
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={offersLocalDelivery}
                onChange={(e) => setOffersLocalDelivery(e.target.checked)}
                className="h-4 w-4 accent-[#FF7A00]"
              />
              Entrega local
            </label>
            {offersLocalDelivery && (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#3D0F57]">
                    Taxa entrega (R$):
                  </span>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(e.target.value)}
                    className="h-10 w-28 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#3D0F57]">
                    Frete grátis acima de (R$, 0=desativado):
                  </span>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={freeShippingMin}
                    onChange={(e) => setFreeShippingMin(e.target.value)}
                    className="h-10 w-28 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                </div>
              </>
            )}
            <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
              <input
                type="checkbox"
                checked={offersExpress}
                onChange={(e) => setOffersExpress(e.target.checked)}
                className="h-4 w-4 accent-[#FF7A00]"
              />
              Entrega Rápida (Uber Flash / 99 Entrega)
            </label>
            {offersExpress && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#3D0F57]">
                  Taxa Entrega Rápida (R$):
                </span>
                <input
                  type="number"
                  step="0.50"
                  min="0"
                  value={expressFee}
                  onChange={(e) => setExpressFee(e.target.value)}
                  className="h-10 w-28 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Fidelidade, Cashback e Clube de Descontos */}
      <div className="space-y-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-5">
        <div>
          <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            Fidelidade, Cashback e Clube de Descontos AXPet
          </h3>
          <p className="text-xs text-[#6E6A78]">
            Escolha se sua loja/serviço oferece Pontos, Cashback ou ambos, e o
            desconto exclusivo para assinantes do Clube AXPet (0 = sem benefício).
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Programa de fidelidade
            </label>
            <select
              value={loyaltyMode}
              onChange={(e) =>
                setLoyaltyMode(
                  e.target.value as "none" | "points" | "cashback" | "both"
                )
              }
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold"
            >
              <option value="none">Desativado</option>
              <option value="cashback">Somente Cashback</option>
              <option value="points">Somente Pontos</option>
              <option value="both">Pontos + Cashback</option>
            </select>
          </div>

          {(loyaltyMode === "cashback" || loyaltyMode === "both") && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Cashback por compra (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={cashbackPercent}
                onChange={(e) => setCashbackPercent(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm"
              />
            </div>
          )}

          {(loyaltyMode === "points" || loyaltyMode === "both") && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Pontos por R$ 1,00 gasto
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={pointsPerBrl}
                onChange={(e) => setPointsPerBrl(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Desconto Clube AXPet (%)
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="50"
              value={clubDiscountPercent}
              onChange={(e) => setClubDiscountPercent(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Galeria de fotos */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
            Galeria de fotos ({galleryUrls.length})
          </h3>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
            <Plus className="h-3.5 w-3.5" />
            {uploadingGallery ? "Enviando..." : "Adicionar foto"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploadingGallery}
              onChange={handleAddGalleryPhoto}
            />
          </label>
        </div>

        {galleryUrls.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {galleryUrls.map((url, idx) => (
              <div
                key={url}
                className="relative aspect-square overflow-hidden rounded-2xl border border-[#5B1A7E]/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Foto ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setGalleryUrls((prev) => prev.filter((u) => u !== url))
                  }
                  aria-label="Remover foto"
                  className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#E5484D] shadow-sm hover:bg-[#E5484D] hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Button type="submit" size="lg" loading={saving}>
        <Save className="h-4 w-4" />
        Salvar alterações da página
      </Button>

      {cropTarget && (
        <ImagePositionModal
          imageSrc={cropTarget.src}
          shape={cropTarget.kind === "logo" ? "circle" : "cover"}
          title={
            cropTarget.kind === "logo"
              ? "Ajustar logo / foto de perfil"
              : "Ajustar capa da página"
          }
          onCancel={closeCrop}
          onConfirm={handleConfirmCrop}
        />
      )}
    </form>
  );
}

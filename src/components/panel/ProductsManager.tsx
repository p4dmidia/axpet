"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Package,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadCompressedImage } from "@/lib/image-upload";
import { formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface ProductRow {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  promo_price: number | null;
  stock_qty: number;
  image_urls: string[];
  is_active: boolean;
}

export interface ProductCategoryOpt {
  id: string;
  name: string;
}

export function ProductsManager({
  userId,
  providerId,
  categories,
  initialProducts,
}: {
  userId: string;
  providerId: string;
  categories: ProductCategoryOpt[];
  initialProducts: ProductRow[];
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [price, setPrice] = useState("");
  const [promoPrice, setPromoPrice] = useState("");
  const [stockQty, setStockQty] = useState("10");
  const [description, setDescription] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const catNameById = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadCompressedImage({
        file,
        bucket: "products",
        userId,
        prefix: "prod",
        maxWidth: 1000,
      });
      setImageUrls((prev) => [...prev, url]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar imagem.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Informe o nome do produto.");
      return;
    }
    const priceNum = Number(price.replace(",", "."));
    if (!price || Number.isNaN(priceNum) || priceNum < 0) {
      setError("Informe um preço válido.");
      return;
    }
    const promoNum = promoPrice ? Number(promoPrice.replace(",", ".")) : null;
    if (promoNum !== null && (Number.isNaN(promoNum) || promoNum >= priceNum)) {
      setError("O preço promocional deve ser menor que o preço normal.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data: created, error: insErr } = await supabase
        .from("products")
        .insert({
          provider_id: providerId,
          category_id: categoryId,
          name: name.trim(),
          description: description.trim(),
          price: priceNum,
          promo_price: promoNum,
          stock_qty: Math.max(0, Number(stockQty) || 0),
          image_urls: imageUrls,
          is_active: true,
        })
        .select(
          "id, category_id, name, description, price, promo_price, stock_qty, image_urls, is_active"
        )
        .single();

      if (insErr || !created) {
        setError("Erro ao cadastrar produto: " + (insErr?.message ?? ""));
        return;
      }

      setProducts((prev) => [created as ProductRow, ...prev]);
      setName("");
      setPrice("");
      setPromoPrice("");
      setStockQty("10");
      setDescription("");
      setImageUrls([]);
      setSuccess("Produto cadastrado na loja!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: ProductRow) {
    setBusyId(item.id);
    try {
      const supabase = createClient();
      await supabase
        .from("products")
        .update({ is_active: !item.is_active })
        .eq("id", item.id)
        .eq("provider_id", providerId);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === item.id ? { ...p, is_active: !p.is_active } : p
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from("products")
        .delete()
        .eq("id", id)
        .eq("provider_id", providerId);
      if (delErr) {
        setError(
          "Não foi possível excluir (pode haver pedidos vinculados). Tente pausar o produto."
        );
      } else {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Plus className="h-5 w-5 text-[#FF7A00]" />
          Cadastrar produto na loja
        </h2>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Nome do produto *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Ração Super Premium 15kg"
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Categoria *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Preço (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="149.90"
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Preço promocional (opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={promoPrice}
                onChange={(e) => setPromoPrice(e.target.value)}
                placeholder="129.90"
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Estoque *
              </label>
              <input
                type="number"
                min="0"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Descrição
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes do produto, indicação de porte/idade..."
              className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFE6F7] px-4 py-2 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
              <Camera className="h-4 w-4" />
              {uploading ? "Enviando foto..." : "Adicionar foto do produto"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={handleUpload}
              />
            </label>
            {imageUrls.map((url) => (
              <div
                key={url}
                className="h-12 w-12 overflow-hidden rounded-xl border border-[#5B1A7E]/15"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>

          <Button type="submit" loading={saving} disabled={uploading}>
            <Plus className="h-4 w-4" />
            Cadastrar produto
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Produtos cadastrados ({products.length})
        </h2>

        {products.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            Nenhum produto cadastrado na sua loja ainda.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <div
                key={p.id}
                className={`card-axpet flex flex-col justify-between overflow-hidden ${
                  p.is_active ? "" : "opacity-60"
                }`}
              >
                <div className="h-40 bg-[#EFE6F7]">
                  {p.image_urls?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image_urls[0]}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#5B1A7E]/40">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[10px] font-bold text-[#5B1A7E]">
                        {catNameById[p.category_id] ?? "Produto"}
                      </span>
                      <span className="text-xs font-bold text-[#6E6A78]">
                        Estoque: {p.stock_qty}
                      </span>
                    </div>
                    <h3 className="font-display mt-2 text-base font-extrabold text-[#5B1A7E]">
                      {p.name}
                    </h3>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-lg font-extrabold text-[#FF7A00]">
                        {formatCurrencyBRL(
                          Number(p.promo_price ?? p.price)
                        )}
                      </span>
                      {p.promo_price && (
                        <span className="text-xs text-[#6E6A78] line-through">
                          {formatCurrencyBRL(Number(p.price))}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end gap-1 border-t border-[#5B1A7E]/10 pt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      loading={busyId === p.id}
                      onClick={() => handleToggle(p)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {p.is_active ? "Pausar" : "Ativar"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      loading={busyId === p.id}
                      onClick={() => handleDelete(p.id)}
                      className="text-[#E5484D] hover:bg-[#E5484D]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Package,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadCompressedImage } from "@/lib/image-upload";
import { formatCurrencyBRL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import {
  DEFAULT_FEE_TABLE,
  FeeSimulatorBox,
  type PlatformFeeTable,
} from "@/components/panel/FeeSimulatorBox";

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
  allows_subscription?: boolean;
  subscription_discount_percent?: number;
  is_cachiblack?: boolean;
  cachiblack_price?: number | null;
  cachiblack_ends_at?: string | null;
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
  feeTable = DEFAULT_FEE_TABLE,
}: {
  userId: string;
  providerId: string;
  categories: ProductCategoryOpt[];
  initialProducts: ProductRow[];
  feeTable?: PlatformFeeTable;
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [price, setPrice] = useState("");
  const [promoPrice, setPromoPrice] = useState("");
  const [stockQty, setStockQty] = useState("10");
  const [description, setDescription] = useState("");
  const [allowsSubscription, setAllowsSubscription] = useState(false);
  const [subscriptionDiscount, setSubscriptionDiscount] = useState("5");
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filtros internos da listagem
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "active" | "paused" | "out_of_stock"
  >("all");

  const catNameById = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" || filterCategory !== "" || filterStatus !== "all";

  const filteredProducts = useMemo(() => {
    const norm = (str: string) =>
      str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const q = norm(searchQuery.trim());

    return products.filter((p) => {
      if (filterCategory && p.category_id !== filterCategory) return false;
      if (filterStatus === "active" && !p.is_active) return false;
      if (filterStatus === "paused" && p.is_active) return false;
      if (filterStatus === "out_of_stock" && p.stock_qty > 0) return false;
      if (q) {
        const haystack = norm(
          `${p.name} ${p.description ?? ""} ${catNameById[p.category_id] ?? ""}`
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, filterCategory, filterStatus, catNameById]);

  function clearFilters() {
    setSearchQuery("");
    setFilterCategory("");
    setFilterStatus("all");
  }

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

  function openCreateForm() {
    setEditingId(null);
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setPrice("");
    setPromoPrice("");
    setStockQty("10");
    setDescription("");
    setAllowsSubscription(false);
    setSubscriptionDiscount("5");
    setImageUrls([]);
    setError(null);
    setSuccess(null);
    setShowCreateForm(true);
  }

  function startEdit(p: ProductRow) {
    setEditingId(p.id);
    setName(p.name);
    setCategoryId(p.category_id);
    setPrice(String(Number(p.price)));
    setPromoPrice(p.promo_price !== null ? String(Number(p.promo_price)) : "");
    setStockQty(String(p.stock_qty));
    setDescription(p.description ?? "");
    setAllowsSubscription(Boolean(p.allows_subscription));
    setSubscriptionDiscount(String(Number(p.subscription_discount_percent ?? 5)));
    setImageUrls(p.image_urls ?? []);
    setError(null);
    setSuccess(null);
    setShowCreateForm(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function closeForm() {
    setShowCreateForm(false);
    setEditingId(null);
  }

  async function handleAdjustStock(item: ProductRow, delta: number) {
    const nextQty = Math.max(0, item.stock_qty + delta);
    if (nextQty === item.stock_qty) return;
    setBusyId(item.id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("products")
        .update({ stock_qty: nextQty })
        .eq("id", item.id)
        .eq("provider_id", providerId);
      if (updErr) {
        setError("Erro ao atualizar estoque: " + updErr.message);
      } else {
        setProducts((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, stock_qty: nextQty } : p))
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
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
      const payload = {
        category_id: categoryId,
        name: name.trim(),
        description: description.trim(),
        price: priceNum,
        promo_price: promoNum,
        stock_qty: Math.max(0, Number(stockQty) || 0),
        image_urls: imageUrls,
        allows_subscription: allowsSubscription,
        subscription_discount_percent: allowsSubscription
          ? Math.min(
              50,
              Math.max(0, Number(subscriptionDiscount.replace(",", ".")) || 0)
            )
          : 0,
      };

      if (editingId) {
        const { data: updated, error: updErr } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId)
          .eq("provider_id", providerId)
          .select(
            "id, category_id, name, description, price, promo_price, stock_qty, image_urls, is_active, allows_subscription, subscription_discount_percent, is_cachiblack, cachiblack_price, cachiblack_ends_at"
          )
          .single();

        if (updErr || !updated) {
          setError("Erro ao atualizar produto: " + (updErr?.message ?? ""));
          return;
        }

        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? (updated as ProductRow) : p))
        );
        closeForm();
        setSuccess("Produto atualizado com sucesso!");
        router.refresh();
        return;
      }

      const { data: created, error: insErr } = await supabase
        .from("products")
        .insert({
          provider_id: providerId,
          ...payload,
          is_active: true,
        })
        .select(
          "id, category_id, name, description, price, promo_price, stock_qty, image_urls, is_active, allows_subscription, subscription_discount_percent"
        )
        .single();

      if (insErr || !created) {
        setError("Erro ao cadastrar produto: " + (insErr?.message ?? ""));
        return;
      }

      setProducts((prev) => [created as ProductRow, ...prev]);
      closeForm();
      setSuccess("Produto cadastrado na loja!");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCachiblack(item: ProductRow) {
    setBusyId(item.id);
    try {
      const nextFlag = !item.is_cachiblack;
      const base = Number(item.promo_price ?? item.price);
      const suggestedPrice = Math.max(1, Math.round(base * 0.85 * 100) / 100);
      const endsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const supabase = createClient();
      await supabase
        .from("products")
        .update({
          is_cachiblack: nextFlag,
          cachiblack_price: nextFlag ? suggestedPrice : null,
          cachiblack_ends_at: nextFlag ? endsAt : null,
        })
        .eq("id", item.id)
        .eq("provider_id", providerId);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? {
                ...p,
                is_cachiblack: nextFlag,
                cachiblack_price: nextFlag ? suggestedPrice : null,
                cachiblack_ends_at: nextFlag ? endsAt : null,
              }
            : p
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSubscription(item: ProductRow) {
    setBusyId(item.id);
    try {
      const nextAllows = !item.allows_subscription;
      const nextDiscount = nextAllows
        ? Number(item.subscription_discount_percent || 5)
        : 0;
      const supabase = createClient();
      await supabase
        .from("products")
        .update({
          allows_subscription: nextAllows,
          subscription_discount_percent: nextDiscount,
        })
        .eq("id", item.id)
        .eq("provider_id", providerId);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? {
                ...p,
                allows_subscription: nextAllows,
                subscription_discount_percent: nextDiscount,
              }
            : p
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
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

      {showCreateForm && (
        <section className="card-axpet p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
              {editingId ? (
                <Pencil className="h-5 w-5 text-[#FF7A00]" />
              ) : (
                <Plus className="h-5 w-5 text-[#FF7A00]" />
              )}
              {editingId ? "Editar produto" : "Cadastrar produto na loja"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-1.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          </div>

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

            <div className="grid gap-3 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-[#3D0F57]">
                <input
                  type="checkbox"
                  checked={allowsSubscription}
                  onChange={(e) => setAllowsSubscription(e.target.checked)}
                  className="h-4 w-4 accent-[#FF7A00]"
                />
                Permitir compra recorrente (Assinatura 15/30/45/60 dias)
              </label>
              {allowsSubscription && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#3D0F57]">
                    Desconto para assinantes (%) — 0 a 50
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="50"
                    value={subscriptionDiscount}
                    onChange={(e) => setSubscriptionDiscount(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-sm"
                  />
                </div>
              )}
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

            <FeeSimulatorBox
              price={Number((promoPrice || price).replace(",", ".")) || 0}
              fees={feeTable}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" loading={saving} disabled={uploading}>
                {editingId ? (
                  <>
                    <Save className="h-4 w-4" />
                    Salvar alterações
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Cadastrar produto
                  </>
                )}
              </Button>
              <Button type="button" variant="ghost" onClick={closeForm}>
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
              Produtos cadastrados ({products.length})
            </h2>
            {hasActiveFilters && (
              <span className="text-xs font-bold text-[#6E6A78]">
                • Mostrando {filteredProducts.length} de {products.length}
              </span>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              if (showCreateForm) {
                closeForm();
              } else {
                openCreateForm();
              }
            }}
          >
            {showCreateForm ? (
              <>
                <X className="h-4 w-4" />
                Fechar formulário
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Cadastrar produto
              </>
            )}
          </Button>
        </div>

        {products.length > 0 && (
          <div className="card-axpet p-4">
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar produto por nome ou descrição..."
                  aria-label="Buscar produto"
                  className="h-10 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-9 pl-10 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#6E6A78] hover:bg-[#EFE6F7] hover:text-[#5B1A7E] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="sm:col-span-3">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  aria-label="Filtrar produto por categoria"
                  className="h-10 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  <option value="">Todas as categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(
                      e.target.value as
                        | "all"
                        | "active"
                        | "paused"
                        | "out_of_stock"
                    )
                  }
                  aria-label="Filtrar produto por status"
                  className="h-10 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  <option value="all">Todos os status</option>
                  <option value="active">Somente ativos</option>
                  <option value="paused">Somente pausados</option>
                  <option value="out_of_stock">Sem estoque</option>
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#5B1A7E] hover:text-[#FF7A00] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar filtros
                </button>
              </div>
            )}
          </div>
        )}

        {products.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            Nenhum produto cadastrado na sua loja ainda.
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            <p>Nenhum produto encontrado com os filtros aplicados.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={clearFilters}
            >
              Limpar filtros
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((p) => (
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
                      <div className="inline-flex items-center gap-1 rounded-full border border-[#5B1A7E]/15 bg-[#FBF8FD] px-1.5 py-0.5">
                        <button
                          type="button"
                          disabled={busyId === p.id || p.stock_qty <= 0}
                          onClick={() => handleAdjustStock(p, -1)}
                          aria-label="Diminuir estoque"
                          className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-extrabold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer disabled:opacity-40"
                        >
                          −
                        </button>
                        <span
                          className={`px-1 text-[11px] font-bold ${
                            p.stock_qty === 0
                              ? "text-[#E5484D]"
                              : "text-[#3D0F57]"
                          }`}
                        >
                          {p.stock_qty === 0 ? "0 un." : `Est.: ${p.stock_qty}`}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => handleAdjustStock(p, 1)}
                          aria-label="Aumentar estoque"
                          className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-extrabold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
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
                    {p.allows_subscription && (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#22A861]/12 px-2.5 py-0.5 text-[10px] font-extrabold text-[#197A46]">
                        <RefreshCw className="h-3 w-3" />
                        Assinatura ativa
                        {Number(p.subscription_discount_percent || 0) > 0
                          ? ` (-${Number(p.subscription_discount_percent)}%)`
                          : ""}
                      </p>
                    )}
                    {p.is_cachiblack && (
                      <p className="mt-1 ml-1 inline-flex items-center gap-1 rounded-full bg-[#3D0F57] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FFB800]">
                        Black Pet{" "}
                        {p.cachiblack_price
                          ? formatCurrencyBRL(Number(p.cachiblack_price))
                          : ""}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap justify-end gap-1 border-t border-[#5B1A7E]/10 pt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === p.id}
                      onClick={() => startEdit(p)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      loading={busyId === p.id}
                      onClick={() => handleToggleCachiblack(p)}
                      title="Incluir ou remover da vitrine Ofertas Relâmpago / Black Pet (15% OFF por 7 dias)"
                    >
                      {p.is_cachiblack ? "Sair Black Pet" : "Black Pet"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      loading={busyId === p.id}
                      onClick={() => handleToggleSubscription(p)}
                      title="Ativar ou desativar compra recorrente"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-[#197A46]" />
                      {p.allows_subscription ? "Sem recorr." : "Recorrente"}
                    </Button>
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

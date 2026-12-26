"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Home,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCurrencyBRL } from "@/lib/utils";
import {
  formatPetSizeLabel,
  PET_SIZE_OPTIONS,
  type PetSizeKey,
} from "@/lib/pet-sizes";
import { Button } from "@/components/ui/Button";
import {
  DEFAULT_FEE_TABLE,
  FeeSimulatorBox,
  type PlatformFeeTable,
} from "@/components/panel/FeeSimulatorBox";

export interface ServiceItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  serves_at_home: boolean;
  pet_size?: string | null;
  is_active: boolean;
}

export interface CategoryOption {
  id: string;
  name: string;
}

export function ServicesManager({
  providerId,
  categories,
  initialServices,
  feeTable = DEFAULT_FEE_TABLE,
}: {
  providerId: string;
  categories: CategoryOption[];
  initialServices: ServiceItem[];
  feeTable?: PlatformFeeTable;
}) {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("60");
  const [petSize, setPetSize] = useState<PetSizeKey>("all");
  const [servesAtHome, setServesAtHome] = useState(false);
  const [description, setDescription] = useState("");

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filtros internos da listagem
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "paused">(
    "all"
  );

  const catNameById = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" || filterCategory !== "" || filterStatus !== "all";

  const filteredServices = useMemo(() => {
    const norm = (str: string) =>
      str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const q = norm(searchQuery.trim());

    return services.filter((item) => {
      if (filterCategory && item.category_id !== filterCategory) return false;
      if (filterStatus === "active" && !item.is_active) return false;
      if (filterStatus === "paused" && item.is_active) return false;
      if (q) {
        const haystack = norm(
          `${item.name} ${item.description ?? ""} ${catNameById[item.category_id] ?? ""}`
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [services, searchQuery, filterCategory, filterStatus, catNameById]);

  function clearFilters() {
    setSearchQuery("");
    setFilterCategory("");
    setFilterStatus("all");
  }

  function openCreateForm() {
    setEditingId(null);
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setPrice("");
    setDuration("60");
    setPetSize("all");
    setServesAtHome(false);
    setDescription("");
    setError(null);
    setSuccess(null);
    setShowCreateForm(true);
  }

  function startEdit(item: ServiceItem) {
    setEditingId(item.id);
    setName(item.name);
    setCategoryId(item.category_id);
    setPrice(String(Number(item.price)));
    setDuration(String(item.duration_minutes));
    setPetSize(((item.pet_size as PetSizeKey) || "all"));
    setServesAtHome(Boolean(item.serves_at_home));
    setDescription(item.description ?? "");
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Informe o nome do serviço.");
      return;
    }
    if (!categoryId) {
      setError("Selecione uma categoria.");
      return;
    }
    const parsedPrice = Number(price.replace(",", "."));
    if (price === "" || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError("Informe um preço válido (ex.: 89.90).");
      return;
    }
    const parsedDuration = Number(duration);
    if (Number.isNaN(parsedDuration) || parsedDuration < 15) {
      setError("A duração mínima é de 15 minutos.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      if (editingId) {
        const { data: updated, error: updErr } = await supabase
          .from("services")
          .update({
            category_id: categoryId,
            name: name.trim(),
            description: description.trim(),
            price: parsedPrice,
            duration_minutes: parsedDuration,
            pet_size: petSize,
            serves_at_home: servesAtHome,
          })
          .eq("id", editingId)
          .eq("provider_id", providerId)
          .select("*")
          .single();

        if (updErr || !updated) {
          setError("Erro ao atualizar serviço: " + (updErr?.message ?? ""));
          setSaving(false);
          return;
        }

        setServices((prev) =>
          prev.map((s) => (s.id === editingId ? (updated as ServiceItem) : s))
        );
        closeForm();
        setSuccess("Serviço atualizado com sucesso!");
        router.refresh();
        return;
      }

      const { data: created, error: insertErr } = await supabase
        .from("services")
        .insert({
          provider_id: providerId,
          category_id: categoryId,
          name: name.trim(),
          description: description.trim(),
          price: parsedPrice,
          duration_minutes: parsedDuration,
          pet_size: petSize,
          serves_at_home: servesAtHome,
          is_active: true,
        })
        .select("*")
        .single();

      if (insertErr || !created) {
        setError("Erro ao cadastrar serviço: " + (insertErr?.message ?? ""));
        setSaving(false);
        return;
      }

      setServices((prev) => [created as ServiceItem, ...prev]);
      setName("");
      setPrice("");
      setDescription("");
      closeForm();
      setSuccess("Serviço cadastrado com sucesso!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao salvar serviço.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item: ServiceItem) {
    setBusyId(item.id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: err } = await supabase
        .from("services")
        .update({ is_active: !item.is_active })
        .eq("id", item.id)
        .eq("provider_id", providerId);
      if (err) {
        setError("Erro ao atualizar status: " + err.message);
      } else {
        setServices((prev) =>
          prev.map((s) =>
            s.id === item.id ? { ...s, is_active: !s.is_active } : s
          )
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: err } = await supabase
        .from("services")
        .delete()
        .eq("id", id)
        .eq("provider_id", providerId);

      if (err) {
        setError(
          "Não foi possível excluir (pode haver agendamentos vinculados). Tente desativar o serviço."
        );
      } else {
        setServices((prev) => prev.filter((s) => s.id !== id));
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
              {editingId ? "Editar serviço" : "Cadastrar novo serviço"}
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

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Nome do serviço *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Banho e Tosa Completa (Porte Pequeno)"
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Categoria *
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Preço (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="89.90"
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Duração (minutos) *
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  <option value="30">30 minutos</option>
                  <option value="45">45 minutos</option>
                  <option value="60">1 hora</option>
                  <option value="90">1h 30min</option>
                  <option value="120">2 horas</option>
                  <option value="180">3 horas</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Porte aceito
                </label>
                <select
                  value={petSize}
                  onChange={(e) => setPetSize(e.target.value as PetSizeKey)}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  {PET_SIZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
                <input
                  type="checkbox"
                  checked={servesAtHome}
                  onChange={(e) => setServesAtHome(e.target.checked)}
                  className="h-4 w-4 accent-[#FF7A00]"
                />
                Atende em domicílio
              </label>
            </div>

            <FeeSimulatorBox
              price={Number(price.replace(",", ".")) || 0}
              fees={feeTable}
            />

            <div>
              <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                Descrição (opcional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="O que está incluso neste serviço..."
                className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" loading={saving}>
                {editingId ? (
                  <>
                    <Save className="h-4 w-4" />
                    Salvar alterações
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Adicionar serviço
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={closeForm}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Lista de serviços */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
              Serviços cadastrados ({services.length})
            </h2>
            {hasActiveFilters && (
              <span className="text-xs font-bold text-[#6E6A78]">
                • Mostrando {filteredServices.length} de {services.length}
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
                Cadastrar serviço
              </>
            )}
          </Button>
        </div>

        {services.length > 0 && (
          <div className="card-axpet p-4">
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar serviço por nome ou descrição..."
                  aria-label="Buscar serviço"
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
                  aria-label="Filtrar por categoria"
                  className="h-10 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  <option value="">Todas as categorias</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(
                      e.target.value as "all" | "active" | "paused"
                    )
                  }
                  aria-label="Filtrar por status"
                  className="h-10 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  <option value="all">Todos os status</option>
                  <option value="active">Somente ativos</option>
                  <option value="paused">Somente pausados</option>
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

        {services.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            Você ainda não cadastrou nenhum serviço. Adicione seu primeiro
            serviço acima para liberar agendamentos.
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            <p>Nenhum serviço encontrado com os filtros aplicados.</p>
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
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredServices.map((item) => (
              <div
                key={item.id}
                className={`card-axpet flex flex-col justify-between p-5 ${
                  item.is_active ? "" : "opacity-65"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#EFE6F7] px-3 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                        {catNameById[item.category_id] ?? "Serviço"}
                      </span>
                      {item.pet_size && item.pet_size !== "all" && (
                        <span className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[11px] font-bold text-[#B85D00]">
                          {formatPetSizeLabel(item.pet_size)}
                        </span>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        item.is_active
                          ? "bg-[#22A861]/15 text-[#22A861]"
                          : "bg-[#6E6A78]/15 text-[#6E6A78]"
                      }`}
                    >
                      {item.is_active ? "Ativo" : "Pausado"}
                    </span>
                  </div>

                  <h3 className="font-display mt-2 text-lg font-extrabold text-[#5B1A7E]">
                    {item.name}
                  </h3>
                  {item.description && (
                    <p className="mt-1 text-xs text-[#6E6A78]">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-bold">
                    <span className="text-lg text-[#FF7A00]">
                      {formatCurrencyBRL(Number(item.price))}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#6E6A78]">
                      <Clock className="h-3.5 w-3.5 text-[#5B1A7E]" />
                      {item.duration_minutes} min
                    </span>
                    {item.serves_at_home && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#22A861]">
                        <Home className="h-3.5 w-3.5" />
                        Domicílio
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#5B1A7E]/10 pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => startEdit(item)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyId === item.id}
                    onClick={() => handleToggleActive(item)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {item.is_active ? "Pausar" : "Ativar"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    className="text-[#E5484D] hover:bg-[#E5484D]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

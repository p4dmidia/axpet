"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CornerDownRight,
  Plus,
  Power,
  Save,
  Tags,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface AdminCategoryRow {
  id: string;
  kind: "service" | "product";
  name: string;
  slug: string;
  commission_percent: number;
  sort_order: number;
  is_active: boolean;
  parent_id: string | null;
}

export function CategoriesManager({
  initialCategories,
}: {
  initialCategories: AdminCategoryRow[];
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [kindFilter, setKindFilter] = useState<"service" | "product">("service");

  // Formulário nova categoria
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [commission, setCommission] = useState("10");
  const [adding, setAdding] = useState(false);

  // Edição inline de comissão
  const [draftCommissions, setDraftCommissions] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      initialCategories.map((c) => [c.id, String(c.commission_percent)])
    )
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const visible = categories.filter((c) => c.kind === kindFilter);
  const rootCategories = visible.filter((c) => !c.parent_id);
  const childrenByParent = new Map<string, AdminCategoryRow[]>();
  const rootIds = new Set(rootCategories.map((r) => r.id));
  for (const c of visible) {
    if (c.parent_id && rootIds.has(c.parent_id)) {
      const list = childrenByParent.get(c.parent_id) ?? [];
      list.push(c);
      childrenByParent.set(c.parent_id, list);
    }
  }
  const orderedVisible: Array<{
    cat: AdminCategoryRow;
    parentName: string | null;
  }> = [];
  for (const root of rootCategories) {
    orderedVisible.push({ cat: root, parentName: null });
    for (const child of childrenByParent.get(root.id) ?? []) {
      orderedVisible.push({ cat: child, parentName: root.name });
    }
  }
  // Caso exista subcategoria órfã, garante exibição
  for (const c of visible) {
    if (c.parent_id && !rootIds.has(c.parent_id)) {
      orderedVisible.push({ cat: c, parentName: null });
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Informe o nome da categoria.");
      return;
    }

    const commNum = Number(commission.replace(",", "."));
    if (Number.isNaN(commNum) || commNum < 0 || commNum > 100) {
      setError("A comissão deve estar entre 0% e 100% (0 = sem comissão).");
      return;
    }

    setAdding(true);
    try {
      const supabase = createClient();
      const parentCat = parentId
        ? rootCategories.find((r) => r.id === parentId) ?? null
        : null;
      const slug = parentCat
        ? slugify(`${parentCat.name} ${name}`)
        : slugify(name);

      const insertPayload: Record<string, unknown> = {
        kind: kindFilter,
        name: name.trim(),
        slug,
        commission_percent: commNum,
        sort_order: visible.length + 1,
        is_active: true,
      };
      if (parentCat) {
        insertPayload.parent_id = parentCat.id;
      }

      const { data: created, error: insErr } = await supabase
        .from("categories")
        .insert(insertPayload)
        .select("*")
        .single();

      if (insErr || !created) {
        setError("Erro ao criar categoria: " + (insErr?.message ?? ""));
        return;
      }

      const row: AdminCategoryRow = {
        id: created.id as string,
        kind: created.kind as "service" | "product",
        name: created.name as string,
        slug: created.slug as string,
        commission_percent: Number(created.commission_percent ?? 0),
        sort_order: Number(created.sort_order ?? 0),
        is_active: Boolean(created.is_active),
        parent_id: (created.parent_id as string | null | undefined) ?? null,
      };
      setCategories((prev) => [...prev, row]);
      setDraftCommissions((prev) => ({
        ...prev,
        [row.id]: String(row.commission_percent),
      }));
      setName("");
      setParentId("");
      setSuccess(
        parentCat
          ? `Subcategoria "${row.name}" criada dentro de "${parentCat.name}"!`
          : `Categoria principal "${row.name}" criada com sucesso!`
      );
      router.refresh();
    } finally {
      setAdding(false);
    }
  }

  async function handleSaveCommission(cat: AdminCategoryRow) {
    setError(null);
    setSuccess(null);
    const val = Number((draftCommissions[cat.id] ?? "0").replace(",", "."));
    if (Number.isNaN(val) || val < 0 || val > 100) {
      setError("Comissão inválida. Informe um valor entre 0 e 100.");
      return;
    }

    setBusyId(cat.id);
    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("categories")
        .update({ commission_percent: val })
        .eq("id", cat.id);
      if (updErr) {
        setError("Erro ao salvar comissão: " + updErr.message);
      } else {
        setCategories((prev) =>
          prev.map((c) =>
            c.id === cat.id ? { ...c, commission_percent: val } : c
          )
        );
        setSuccess(
          `Comissão de "${cat.name}" atualizada para ${val}%${
            val === 0 ? " (sem comissão)" : ""
          }.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(cat: AdminCategoryRow) {
    setBusyId(cat.id);
    try {
      const supabase = createClient();
      await supabase
        .from("categories")
        .update({ is_active: !cat.is_active })
        .eq("id", cat.id);
      setCategories((prev) =>
        prev.map((c) =>
          c.id === cat.id ? { ...c, is_active: !c.is_active } : c
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setKindFilter("service");
            setParentId("");
          }}
          className={cn(
            "rounded-full px-5 py-2 text-sm font-bold cursor-pointer",
            kindFilter === "service"
              ? "bg-[#5B1A7E] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
          )}
        >
          Categorias de Serviços
        </button>
        <button
          type="button"
          onClick={() => {
            setKindFilter("product");
            setParentId("");
          }}
          className={cn(
            "rounded-full px-5 py-2 text-sm font-bold cursor-pointer",
            kindFilter === "product"
              ? "bg-[#5B1A7E] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
          )}
        >
          Categorias de Produtos
        </button>
      </div>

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

      {/* Nova categoria ou subcategoria */}
      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Plus className="h-5 w-5 text-[#FF7A00]" />
          Nova categoria / subcategoria de{" "}
          {kindFilter === "service" ? "serviço" : "produto"}
        </h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Nome *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                kindFilter === "service"
                  ? "Ex.: Tosa na Tesoura"
                  : "Ex.: Ração Filhote"
              }
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Nível / Categoria pai
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            >
              <option value="">Categoria Principal</option>
              {rootCategories.map((root) => (
                <option key={root.id} value={root.id}>
                  Subcategoria de: {root.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Comissão (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div className="self-end">
            <Button type="submit" size="sm" className="w-full" loading={adding}>
              <Plus className="h-4 w-4" />
              Criar
            </Button>
          </div>
        </form>
      </section>

      {/* Lista com hierarquia e edição direta de comissão */}
      <section className="card-axpet divide-y divide-[#5B1A7E]/10 overflow-hidden">
        {orderedVisible.map(({ cat, parentName }) => (
          <div
            key={cat.id}
            className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
              cat.is_active ? "" : "opacity-60"
            } ${parentName ? "bg-[#FBF8FD]/70 sm:pl-10" : ""}`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  parentName
                    ? "bg-[#FFF3E0] text-[#FF7A00]"
                    : "bg-[#EFE6F7] text-[#FF7A00]"
                }`}
              >
                {parentName ? (
                  <CornerDownRight className="h-5 w-5" />
                ) : (
                  <Tags className="h-5 w-5" />
                )}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-extrabold text-[#5B1A7E]">
                    {cat.name}
                  </p>
                  {parentName ? (
                    <span className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[10px] font-extrabold text-[#B85D00]">
                      Subcategoria de {parentName}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5B1A7E]">
                      Principal
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6E6A78]">
                  slug: {cat.slug} •{" "}
                  <strong
                    className={
                      cat.is_active ? "text-[#22A861]" : "text-[#6E6A78]"
                    }
                  >
                    {cat.is_active ? "Ativa" : "Inativa"}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-bold text-[#3D0F57]">
                Comissão %:
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={draftCommissions[cat.id] ?? String(cat.commission_percent)}
                onChange={(e) =>
                  setDraftCommissions((prev) => ({
                    ...prev,
                    [cat.id]: e.target.value,
                  }))
                }
                className="h-9 w-20 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-2.5 text-sm font-bold text-[#5B1A7E]"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                loading={busyId === cat.id}
                onClick={() => handleSaveCommission(cat)}
              >
                <Save className="h-3.5 w-3.5" />
                Salvar %
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                loading={busyId === cat.id}
                onClick={() => handleToggle(cat)}
              >
                <Power className="h-3.5 w-3.5" />
                {cat.is_active ? "Desativar" : "Ativar"}
              </Button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export interface RawCategoryRow {
  id: string;
  name: string;
  slug?: string;
  parent_id?: string | null;
  sort_order?: number;
}

/**
 * Ordena categorias colocando cada subcategoria logo abaixo da categoria principal,
 * formatando o rótulo como "Categoria Pai → Subcategoria" para selects de formulário.
 */
export function formatHierarchicalCategories<T extends RawCategoryRow>(
  rows: T[]
): Array<{ id: string; name: string; slug: string; parent_id: string | null }> {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const roots = rows.filter((r) => !r.parent_id || !byId.has(r.parent_id));
  const childrenByParent = new Map<string, T[]>();

  for (const r of rows) {
    if (r.parent_id && byId.has(r.parent_id)) {
      const list = childrenByParent.get(r.parent_id) ?? [];
      list.push(r);
      childrenByParent.set(r.parent_id, list);
    }
  }

  const out: Array<{
    id: string;
    name: string;
    slug: string;
    parent_id: string | null;
  }> = [];

  for (const root of roots) {
    out.push({
      id: root.id,
      name: root.name,
      slug: root.slug ?? "",
      parent_id: null,
    });
    const children = childrenByParent.get(root.id) ?? [];
    for (const child of children) {
      out.push({
        id: child.id,
        name: `${root.name} → ${child.name}`,
        slug: child.slug ?? "",
        parent_id: root.id,
      });
    }
  }

  return out;
}

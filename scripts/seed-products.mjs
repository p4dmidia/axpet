import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function seedProducts() {
  const { data: prov } = await supabase
    .from("providers")
    .select("id")
    .eq("slug", "petshop-patinhas-felizes")
    .single();

  if (!prov) throw new Error("Petshop Patinhas Felizes não encontrado.");

  const { data: existing } = await supabase
    .from("products")
    .select("id")
    .eq("provider_id", prov.id)
    .limit(1);

  if (existing && existing.length > 0) {
    console.log("Produtos iniciais já existem.");
    return;
  }

  const { data: cats } = await supabase
    .from("categories")
    .select("id, slug")
    .eq("kind", "product");
  const catBySlug = Object.fromEntries((cats ?? []).map((c) => [c.slug, c.id]));

  const rows = [
    {
      provider_id: prov.id,
      category_id: catBySlug["racao"],
      name: "Ração Super Premium Cães Adultos 10kg",
      description:
        "Nutrição balanceada com ômega 3 e 6 para pelagem brilhante e digestão saudável.",
      price: 189.9,
      promo_price: 159.9,
      stock_qty: 18,
      image_urls: [
        "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80",
      ],
    },
    {
      provider_id: prov.id,
      category_id: catBySlug["petiscos"],
      name: "Petisco Natural Bifinho de Frango 200g",
      description:
        "Feito com carne de frango selecionada, sem corantes artificiais. Ideal para recompensas.",
      price: 29.9,
      promo_price: null,
      stock_qty: 35,
      image_urls: [
        "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=800&q=80",
      ],
    },
    {
      provider_id: prov.id,
      category_id: catBySlug["brinquedos"],
      name: "Bola Mordedor Resistente Pet Play",
      description:
        "Borracha atóxica super resistente para cães de médio e grande porte.",
      price: 49.9,
      promo_price: 39.9,
      stock_qty: 24,
      image_urls: [
        "https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=800&q=80",
      ],
    },
    {
      provider_id: prov.id,
      category_id: catBySlug["higiene"],
      name: "Shampoo Hipoalergênico Aveia & Camomila 500ml",
      description:
        "Fórmula suave para peles sensíveis, limpa sem agredir e deixa um cheirinho leve.",
      price: 54.9,
      promo_price: null,
      stock_qty: 20,
      image_urls: [
        "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=800&q=80",
      ],
    },
  ].filter((r) => r.category_id);

  const { error } = await supabase.from("products").insert(rows);
  if (error) throw error;
  console.log(`Seed de ${rows.length} produtos reais concluído!`);
}

seedProducts().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});

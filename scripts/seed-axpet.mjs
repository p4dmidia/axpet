import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local não encontrado na raiz do projeto.");
  }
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

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !secretKey) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureAuthUser({ email, password, full_name }) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );
  if (existing) return existing.id;

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (error) throw error;
  return data.user.id;
}

async function seed() {
  console.log("1) Criando usuários reais no Supabase Auth...");
  const adminId = await ensureAuthUser({
    email: "admin@axpet.com.br",
    password: "Axpet@2026!",
    full_name: "Equipe Admin AXPET",
  });
  const camilaId = await ensureAuthUser({
    email: "camila@axpet.com.br",
    password: "Axpet@2026!",
    full_name: "Camila Souza",
  });
  const patinhasId = await ensureAuthUser({
    email: "patinhas@axpet.com.br",
    password: "Axpet@2026!",
    full_name: "Petshop Patinhas Felizes",
  });
  const rafaelId = await ensureAuthUser({
    email: "rafael@axpet.com.br",
    password: "Axpet@2026!",
    full_name: "Rafael Oliveira",
  });

  console.log("2) Atualizando perfis em public.profiles...");
  await supabase.from("profiles").upsert([
    {
      id: adminId,
      full_name: "Equipe Admin AXPET",
      email: "admin@axpet.com.br",
      phone: "(11) 99999-0001",
      is_tutor: true,
      is_provider: false,
      is_admin: true,
    },
    {
      id: camilaId,
      full_name: "Camila Souza",
      email: "camila@axpet.com.br",
      phone: "(11) 98888-1111",
      is_tutor: true,
      is_provider: false,
      is_admin: false,
    },
    {
      id: patinhasId,
      full_name: "Petshop Patinhas Felizes",
      email: "patinhas@axpet.com.br",
      phone: "(11) 97777-2222",
      is_tutor: true,
      is_provider: true,
      is_admin: false,
    },
    {
      id: rafaelId,
      full_name: "Rafael Oliveira",
      email: "rafael@axpet.com.br",
      phone: "(11) 96666-3333",
      is_tutor: true,
      is_provider: true,
      is_admin: false,
    },
  ]);

  console.log("3) Buscando categorias de serviço...");
  const { data: categories, error: catErr } = await supabase
    .from("categories")
    .select("id, slug, kind");
  if (catErr) throw catErr;
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  console.log("4) Cadastrando Petshop Patinhas Felizes e Passeador Rafael...");
  const { data: patinhasProv, error: p1Err } = await supabase
    .from("providers")
    .upsert(
      {
        user_id: patinhasId,
        type: "company",
        business_name: "Petshop Patinhas Felizes",
        slug: "petshop-patinhas-felizes",
        document_type: "cnpj",
        document_number: "12345678000190",
        description:
          "Banho, tosa, consultas veterinárias e muito carinho para cães e gatos no coração de Pinheiros.",
        phone: "(11) 3030-4545",
        whatsapp: "11977772222",
        address_zip: "05422-001",
        address_street: "Rua dos Pinheiros",
        address_number: "840",
        address_neighborhood: "Pinheiros",
        address_city: "São Paulo",
        address_state: "SP",
        latitude: -23.5667,
        longitude: -46.6889,
        serves_at_home: false,
        offers_local_delivery: true,
        local_delivery_fee: 15.0,
        offers_pickup: true,
        approval_status: "approved",
        rating_avg: 4.9,
        rating_count: 32,
      },
      { onConflict: "user_id" }
    )
    .select("id")
    .single();
  if (p1Err) throw p1Err;

  const { data: rafaelProv, error: p2Err } = await supabase
    .from("providers")
    .upsert(
      {
        user_id: rafaelId,
        type: "professional",
        business_name: "Rafael Passeador & Adestrador",
        slug: "rafael-passeador",
        document_type: "cpf",
        document_number: "32165498700",
        description:
          "Passeios seguros com monitoramento, gasto de energia e socialização positiva para cães de todos os portes.",
        phone: "(11) 96666-3333",
        whatsapp: "11966663333",
        address_zip: "05433-000",
        address_street: "Rua Harmonia",
        address_number: "410",
        address_neighborhood: "Vila Madalena",
        address_city: "São Paulo",
        address_state: "SP",
        latitude: -23.5535,
        longitude: -46.6908,
        serves_at_home: true,
        offers_local_delivery: false,
        local_delivery_fee: 0,
        offers_pickup: false,
        approval_status: "approved",
        rating_avg: 4.8,
        rating_count: 19,
      },
      { onConflict: "user_id" }
    )
    .select("id")
    .single();
  if (p2Err) throw p2Err;

  // Categorias dos providers
  const provCats = [
    { provider_id: patinhasProv.id, category_id: catBySlug["banho-e-tosa"] },
    { provider_id: patinhasProv.id, category_id: catBySlug["veterinario"] },
    { provider_id: rafaelProv.id, category_id: catBySlug["passeador"] },
    { provider_id: rafaelProv.id, category_id: catBySlug["adestrador"] },
  ].filter((x) => x.category_id);

  await supabase
    .from("provider_categories")
    .upsert(provCats, { onConflict: "provider_id,category_id" });

  // Funcionários do Petshop Patinhas Felizes
  const { data: existingStaff } = await supabase
    .from("provider_staff")
    .select("id, name")
    .eq("provider_id", patinhasProv.id);

  if (!existingStaff || existingStaff.length === 0) {
    await supabase.from("provider_staff").insert([
      {
        provider_id: patinhasProv.id,
        name: "Juliana Mendes",
        role_title: "Groomer (Banho e Tosa)",
      },
      {
        provider_id: patinhasProv.id,
        name: "Dr. Lucas Ferreira",
        role_title: "Médico Veterinário",
      },
    ]);
  }

  // Serviços
  const { data: existingServices } = await supabase
    .from("services")
    .select("id")
    .in("provider_id", [patinhasProv.id, rafaelProv.id]);

  if (!existingServices || existingServices.length === 0) {
    await supabase.from("services").insert([
      {
        provider_id: patinhasProv.id,
        category_id: catBySlug["banho-e-tosa"],
        name: "Banho e Tosa Higiênica (Porte Médio)",
        description:
          "Banho relaxante com shampoo hipoalergênico, secagem silenciosa, corte de unhas e tosa higiênica.",
        price: 89.9,
        duration_minutes: 60,
        serves_at_home: false,
      },
      {
        provider_id: patinhasProv.id,
        category_id: catBySlug["veterinario"],
        name: "Consulta Veterinária Geral",
        description:
          "Avaliação clínica completa, atualização de carteirinha de vacinas e orientações preventivas.",
        price: 160.0,
        duration_minutes: 45,
        serves_at_home: false,
      },
      {
        provider_id: rafaelProv.id,
        category_id: catBySlug["passeador"],
        name: "Passeio Individual (60 min)",
        description:
          "Passeio exclusivo com busca e entrega na residência, hidratação e envio de fotos ao final.",
        price: 55.0,
        duration_minutes: 60,
        serves_at_home: true,
      },
      {
        provider_id: rafaelProv.id,
        category_id: catBySlug["adestrador"],
        name: "Sessão de Adestramento Positivo",
        description:
          "Aula prática em domicílio focada em comandos básicos e etiqueta no passeio.",
        price: 130.0,
        duration_minutes: 60,
        serves_at_home: true,
      },
    ]);
  }

  // Grade semanal de horários (Seg a Sáb, 09:00 às 18:00)
  const { data: existingAvail } = await supabase
    .from("provider_availability")
    .select("id")
    .in("provider_id", [patinhasProv.id, rafaelProv.id]);

  if (!existingAvail || existingAvail.length === 0) {
    const availRows = [];
    for (const pid of [patinhasProv.id, rafaelProv.id]) {
      for (const dow of [1, 2, 3, 4, 5, 6]) {
        availRows.push({
          provider_id: pid,
          day_of_week: dow,
          start_time: "09:00",
          end_time: "18:00",
          is_active: true,
        });
      }
    }
    await supabase.from("provider_availability").insert(availRows);
  }

  console.log("5) Cadastrando cachorro Thor (da tutora Camila) e carteirinha...");
  const { data: existingPets } = await supabase
    .from("pets")
    .select("id")
    .eq("tutor_id", camilaId);

  let thorId = existingPets?.[0]?.id;
  if (!thorId) {
    const { data: thor, error: thorErr } = await supabase
      .from("pets")
      .insert({
        tutor_id: camilaId,
        name: "Thor",
        species: "dog",
        breed: "Golden Retriever",
        birth_date: "2023-06-15",
        age_label: "3 anos",
        size: "large",
        sex: "male",
        bio: "Ama passear no parque, buscar bolinha e ganhar petisco depois do banho!",
      })
      .select("id")
      .single();
    if (thorErr) throw thorErr;
    thorId = thor.id;

    await supabase.from("pet_health_records").insert([
      {
        pet_id: thorId,
        record_type: "vaccine",
        title: "Vacina V10 (Polivalente)",
        details: "Aplicada na Clínica Patinhas Felizes — lote V10-2026",
        record_date: "2026-06-20",
        next_due_date: "2027-06-20",
      },
      {
        pet_id: thorId,
        record_type: "vaccine",
        title: "Vacina Antirrábica",
        details: "Dose anual em dia",
        record_date: "2026-07-10",
        next_due_date: "2027-07-10",
      },
      {
        pet_id: thorId,
        record_type: "weight",
        title: "Pesagem de rotina",
        details: "Peso ideal para porte e idade",
        value_numeric: 31.4,
        record_date: "2026-11-15",
      },
      {
        pet_id: thorId,
        record_type: "allergy",
        title: "Sensibilidade a shampoo perfumado forte",
        details: "Usar sempre shampoo hipoalergênico no banho",
        record_date: "2026-05-01",
      },
    ]);
  }

  console.log("6) Cadastrando banners iniciais da Home...");
  const { data: existingBanners } = await supabase
    .from("home_banners")
    .select("id")
    .limit(1);

  if (!existingBanners || existingBanners.length === 0) {
    await supabase.from("home_banners").insert([
      {
        title: "Banho & Tosa perto de você",
        subtitle: "Agende em poucos cliques com profissionais avaliados",
        image_url:
          "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1200&q=80",
        link_url: "/servicos?categoria=banho-e-tosa",
        sort_order: 1,
        is_active: true,
      },
      {
        title: "Passeadores de confiança no seu bairro",
        subtitle: "Mais energia e bem-estar para o seu melhor amigo",
        image_url:
          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80",
        link_url: "/servicos?categoria=passeador",
        sort_order: 2,
        is_active: true,
      },
    ]);
  }

  console.log("Seed AXPET concluído com sucesso!");
  console.log("Contas de teste criadas (senha padrão: Axpet@2026!):");
  console.log(" - Admin: admin@axpet.com.br");
  console.log(" - Tutora Camila (pet Thor): camila@axpet.com.br");
  console.log(" - Empresa Petshop Patinhas Felizes: patinhas@axpet.com.br");
  console.log(" - Profissional Passeador Rafael: rafael@axpet.com.br");
}

seed().catch((err) => {
  console.error("Erro no seed:", err.message ?? err);
  process.exit(1);
});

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

async function seedSocial() {
  const { data: camila } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", "camila@axpet.com.br")
    .single();
  const { data: thor } = await supabase
    .from("pets")
    .select("id")
    .eq("tutor_id", camila.id)
    .limit(1)
    .single();
  const { data: patinhas } = await supabase
    .from("providers")
    .select("id, user_id")
    .eq("slug", "petshop-patinhas-felizes")
    .single();
  const { data: banhoSrv } = await supabase
    .from("services")
    .select("id")
    .eq("provider_id", patinhas.id)
    .limit(1)
    .single();

  const { data: existingPosts } = await supabase
    .from("posts")
    .select("id")
    .limit(1);

  if (!existingPosts || existingPosts.length === 0) {
    const { data: p1 } = await supabase
      .from("posts")
      .insert({
        author_user_id: camila.id,
        pet_id: thor.id,
        post_type: "feed",
        caption:
          "Dia de parque e muita bolinha! Quem mais ama correr na grama? 🐾💛",
        media_urls: [
          "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=1080&q=80",
        ],
        media_type: "image",
        likes_count: 14,
      })
      .select("id")
      .single();

    const { data: p2 } = await supabase
      .from("posts")
      .insert({
        author_user_id: patinhas.user_id,
        provider_id: patinhas.id,
        post_type: "feed",
        caption:
          "Olha só o resultado do nosso Banho e Tosa com shampoo hipoalergênico! Agende o horário do seu pet clicando na tag acima ✨",
        media_urls: [
          "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1080&q=80",
        ],
        media_type: "image",
        likes_count: 23,
      })
      .select("id")
      .single();

    if (p2 && banhoSrv) {
      await supabase
        .from("post_tags")
        .insert({ post_id: p2.id, service_id: banhoSrv.id });
    }
    console.log("Posts iniciais criados:", p1?.id, p2?.id);
  }

  const { data: existingStories } = await supabase
    .from("stories")
    .select("id")
    .limit(1);

  if (!existingStories || existingStories.length === 0) {
    const expires = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    await supabase.from("stories").insert([
      {
        author_user_id: camila.id,
        pet_id: thor.id,
        media_url:
          "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=80",
        media_type: "image",
        caption: "Thor pronto pro passeio de hoje! 🐾",
        expires_at: expires,
      },
      {
        author_user_id: patinhas.user_id,
        provider_id: patinhas.id,
        media_url:
          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80",
        media_type: "image",
        caption: "Agenda aberta para Banho & Tosa esta semana no Patinhas Felizes!",
        expires_at: expires,
      },
    ]);
    console.log("Stories iniciais criados!");
  }
}

seedSocial().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});

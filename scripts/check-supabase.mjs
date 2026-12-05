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

async function main() {
  const { data: settings, error: settingsError } = await supabase
    .from("platform_settings")
    .select("id, platform_name")
    .limit(1);

  if (settingsError) {
    console.log("SCHEMA_READY=false");
    console.log("ERROR=" + settingsError.message);
    process.exit(0);
  }

  const { count: categoriesCount } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true });

  const { count: providersCount } = await supabase
    .from("providers")
    .select("id", { count: "exact", head: true });

  console.log("SCHEMA_READY=true");
  console.log("PLATFORM=" + (settings?.[0]?.platform_name ?? "unknown"));
  console.log("CATEGORIES=" + (categoriesCount ?? 0));
  console.log("PROVIDERS=" + (providersCount ?? 0));
}

main().catch((err) => {
  console.error("FATAL=" + err.message);
  process.exit(1);
});

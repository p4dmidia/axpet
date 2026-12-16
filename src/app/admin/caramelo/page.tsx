import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  AdminCarameloKbClient,
  type KnowledgeDocRow,
} from "@/components/admin/AdminCarameloKbClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Caramelo IA (Base de Conhecimento) — Admin AXPET",
};

export default async function AdminCarameloPage() {
  const { userId } = await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("caramelo_knowledge_docs")
    .select("*")
    .order("updated_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Caramelo IA — Base de Conhecimento
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Cadastre textos ou importe arquivos .TXT/.PDF com regras, dúvidas e
          informações oficiais. O Caramelo IA usa esta base junto com serviços,
          produtos, eventos e Central de Ajuda para responder de forma natural.
        </p>
      </div>

      <AdminCarameloKbClient
        userId={userId}
        initialDocs={(data ?? []) as KnowledgeDocRow[]}
      />
    </div>
  );
}

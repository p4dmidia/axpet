import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  CarameloAdminChat,
  type AdminCarameloLogRow,
} from "@/components/admin/CarameloAdminChat";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Caramelo Admin — Assistente Gerencial AXPET",
};

export default async function CarameloAdminPage() {
  await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("caramelo_admin_logs")
    .select("id, question, answer, query_used, was_blocked, created_at")
    .order("created_at", { ascending: false })
    .limit(40);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Caramelo Admin — Assistente Gerencial
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Consulte indicadores reais da plataforma em linguagem natural com
          segurança reforçada (somente leitura).
        </p>
      </div>

      <CarameloAdminChat
        initialLogs={(data ?? []) as AdminCarameloLogRow[]}
      />
    </div>
  );
}

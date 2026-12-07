import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  NotificationsList,
  type NotificationItem,
} from "@/components/notifications/NotificationsList";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Notificações — AXPET",
};

export default async function NotificacoesPage() {
  const currentUser = await getCurrentUserContext();
  if (!currentUser) {
    redirect("/entrar?next=/notificacoes");
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, title, body, link_url, is_read, created_at")
    .eq("user_id", currentUser.userId)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Notificações
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Avisos sobre seus agendamentos, pedidos e novidades da sua conta.
        </p>
      </div>

      <NotificationsList
        userId={currentUser.userId}
        initialItems={(data as NotificationItem[] | null) ?? []}
      />
    </div>
  );
}

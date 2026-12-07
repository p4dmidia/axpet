"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { Button } from "@/components/ui/Button";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export function NotificationsList({
  userId,
  initialItems,
}: {
  userId: string;
  initialItems: NotificationItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [markingAll, setMarkingAll] = useState(false);

  const unreadCount = items.filter((n) => !n.is_read).length;

  async function markOneRead(id: string) {
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", userId);
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    router.refresh();
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      router.refresh();
    } finally {
      setMarkingAll(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="card-axpet p-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE6F7] text-[#FF7A00]">
          <Bell className="h-7 w-7" />
        </span>
        <h2 className="font-display mt-4 text-2xl font-extrabold text-[#5B1A7E]">
          Tudo tranquilo por aqui!
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Você ainda não recebeu notificações.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={markingAll}
            onClick={markAllRead}
          >
            <CheckCheck className="h-4 w-4" />
            Marcar todas como lidas ({unreadCount})
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={`card-axpet flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
              item.is_read ? "opacity-75" : "border-l-4 border-l-[#FF7A00]"
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {!item.is_read && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF7A00]" />
                )}
                <h3 className="font-display text-base font-extrabold text-[#5B1A7E]">
                  {item.title}
                </h3>
              </div>
              <p className="text-sm text-[#2B2B33]">{item.body}</p>
              <p className="text-[11px] font-semibold text-[#6E6A78]">
                {formatDateTimeBR(item.created_at)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {item.link_url && (
                <Link
                  href={item.link_url}
                  onClick={() => !item.is_read && markOneRead(item.id)}
                  className="inline-flex h-9 items-center rounded-full bg-[#EFE6F7] px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                >
                  Abrir
                </Link>
              )}
              {!item.is_read && (
                <button
                  type="button"
                  onClick={() => markOneRead(item.id)}
                  className="text-xs font-bold text-[#6E6A78] hover:text-[#5B1A7E] cursor-pointer"
                >
                  Marcar lida
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Ban, CheckCircle2, Search, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { Button } from "@/components/ui/Button";

export interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  is_tutor: boolean;
  is_provider: boolean;
  is_admin: boolean;
  is_blocked: boolean;
  created_at: string;
}

export function UsersManager({
  currentAdminId,
  initialUsers,
}: {
  currentAdminId: string;
  initialUsers: AdminUserRow[];
}) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [users, query]);

  async function toggleBlock(user: AdminUserRow) {
    if (user.id === currentAdminId) return;
    setBusyId(user.id);
    try {
      const supabase = createClient();
      const nextBlocked = !user.is_blocked;
      await supabase
        .from("profiles")
        .update({ is_blocked: nextBlocked })
        .eq("id", user.id);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, is_blocked: nextBlocked } : u
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleAdmin(user: AdminUserRow) {
    if (user.id === currentAdminId) return;
    setBusyId(user.id);
    try {
      const supabase = createClient();
      const nextAdmin = !user.is_admin;
      await supabase
        .from("profiles")
        .update({ is_admin: nextAdmin })
        .eq("id", user.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_admin: nextAdmin } : u))
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#FF7A00]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar usuário por nome ou e-mail..."
          className="h-11 w-full rounded-full border border-[#5B1A7E]/20 bg-white pr-4 pl-11 text-sm"
        />
      </div>

      <div className="card-axpet divide-y divide-[#5B1A7E]/10 overflow-hidden">
        {filtered.map((u) => (
          <div
            key={u.id}
            className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-base font-extrabold text-[#5B1A7E]">
                  {u.full_name || "Sem nome"}
                </p>
                {u.is_admin && (
                  <span className="rounded-full bg-[#5B1A7E] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Admin
                  </span>
                )}
                {u.is_provider && (
                  <span className="rounded-full bg-[#FFF3E0] px-2.5 py-0.5 text-[10px] font-bold text-[#FF7A00]">
                    Profissional/Empresa
                  </span>
                )}
                {u.is_blocked && (
                  <span className="rounded-full bg-[#E5484D]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#E5484D]">
                    Bloqueado
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6E6A78]">
                {u.email} {u.phone ? `• ${u.phone}` : ""} • Cadastro:{" "}
                {formatDateTimeBR(u.created_at)}
              </p>
            </div>

            {u.id !== currentAdminId && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={busyId === u.id}
                  onClick={() => toggleAdmin(u)}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {u.is_admin ? "Remover Admin" : "Tornar Admin"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={u.is_blocked ? "secondary" : "ghost"}
                  loading={busyId === u.id}
                  onClick={() => toggleBlock(u)}
                  className={
                    u.is_blocked ? "" : "text-[#E5484D] hover:bg-[#E5484D]/10"
                  }
                >
                  {u.is_blocked ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Desbloquear
                    </>
                  ) : (
                    <>
                      <Ban className="h-3.5 w-3.5" />
                      Bloquear
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

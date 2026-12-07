"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Plus, Power, Trash2, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export interface StaffMember {
  id: string;
  name: string;
  role_title: string | null;
  avatar_url: string | null;
  is_active: boolean;
}

export function StaffManager({
  providerId,
  initialStaff,
}: {
  providerId: string;
  initialStaff: StaffMember[];
}) {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Informe o nome do funcionário.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data: created, error: insErr } = await supabase
        .from("provider_staff")
        .insert({
          provider_id: providerId,
          name: name.trim(),
          role_title: roleTitle.trim(),
          is_active: true,
        })
        .select("id, name, role_title, avatar_url, is_active")
        .single();

      if (insErr || !created) {
        setError("Erro ao adicionar funcionário: " + (insErr?.message ?? ""));
        setSaving(false);
        return;
      }

      setStaff((prev) => [created as StaffMember, ...prev]);
      setName("");
      setRoleTitle("");
      setSuccess("Funcionário adicionado à equipe!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao adicionar funcionário.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(member: StaffMember) {
    setBusyId(member.id);
    try {
      const supabase = createClient();
      await supabase
        .from("provider_staff")
        .update({ is_active: !member.is_active })
        .eq("id", member.id)
        .eq("provider_id", providerId);
      setStaff((prev) =>
        prev.map((m) =>
          m.id === member.id ? { ...m, is_active: !m.is_active } : m
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      const supabase = createClient();
      await supabase
        .from("provider_staff")
        .delete()
        .eq("id", id)
        .eq("provider_id", providerId);
      setStaff((prev) => prev.filter((m) => m.id !== id));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="card-axpet p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Plus className="h-5 w-5 text-[#FF7A00]" />
          Adicionar membro da equipe
        </h2>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Os tutores poderão escolher um profissional específico ou deixar sem
          preferência no agendamento.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleAdd} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Nome *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Dra. Ana Paula"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Cargo / Especialidade
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Ex.: Médica Veterinária, Groomer"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="self-end">
            <Button type="submit" className="w-full" loading={saving}>
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Equipe cadastrada ({staff.length})
        </h2>

        {staff.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            Nenhum funcionário cadastrado ainda.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {staff.map((m) => (
              <div
                key={m.id}
                className={`card-axpet flex items-center justify-between gap-3 p-4 ${
                  m.is_active ? "" : "opacity-60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E]">
                    <User className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-base font-extrabold text-[#5B1A7E]">
                      {m.name}
                    </p>
                    <p className="text-xs text-[#6E6A78]">
                      {m.role_title || "Atendimento"} •{" "}
                      <span
                        className={
                          m.is_active
                            ? "font-bold text-[#22A861]"
                            : "font-bold text-[#6E6A78]"
                        }
                      >
                        {m.is_active ? "Ativo" : "Inativo"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyId === m.id}
                    onClick={() => handleToggle(m)}
                  >
                    <Power className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyId === m.id}
                    onClick={() => handleDelete(m.id)}
                    className="text-[#E5484D] hover:bg-[#E5484D]/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

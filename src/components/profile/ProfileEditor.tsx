"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, CheckCircle2, LogOut, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export function ProfileEditor({
  userId,
  initialFullName,
  initialPhone,
  email,
}: {
  userId: string;
  initialFullName: string;
  initialPhone: string;
  email: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (fullName.trim().length < 2) {
      setError("Informe seu nome completo.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (updateError) {
        setError("Não foi possível salvar: " + updateError.message);
        setSaving(false);
        return;
      }

      setSuccess("Dados atualizados com sucesso!");
      router.refresh();
    } catch {
      setError("Erro de conexão ao salvar seus dados.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Nome completo
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Telefone / WhatsApp
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
          E-mail da conta
        </label>
        <input
          type="email"
          value={email}
          disabled
          className="h-11 w-full rounded-2xl border border-[#5B1A7E]/10 bg-[#EFE6F7]/50 px-4 text-sm text-[#6E6A78]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" />
          Salvar alterações
        </Button>

        <Button
          type="button"
          variant="ghost"
          loading={loggingOut}
          onClick={handleLogout}
          className="text-[#E5484D] hover:bg-[#E5484D]/10"
        >
          <LogOut className="h-4 w-4" />
          Sair da conta
        </Button>
      </div>
    </form>
  );
}

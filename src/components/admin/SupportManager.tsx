"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  MessageSquareHeart,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface AdminSupportMessage {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: "open" | "answered" | "closed";
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

const CAT_LABELS: Record<string, string> = {
  duvida: "Dúvida",
  sugestao: "Sugestão",
  reclamacao: "Reclamação",
  parceria: "Parceria",
  problema_tecnico: "Técnico",
};

export function SupportManager({
  adminUserId,
  initialMessages,
}: {
  adminUserId: string;
  initialMessages: AdminSupportMessage[];
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "open" | "answered" | "closed"
  >("all");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = messages.filter((m) => {
    if (statusFilter !== "all" && m.status !== statusFilter) return false;
    if (catFilter !== "all" && m.category !== catFilter) return false;
    return true;
  });

  async function handleReply(msg: AdminSupportMessage) {
    const reply = (replyDraft[msg.id] ?? "").trim();
    if (reply.length < 3) {
      setError("Escreva uma resposta antes de enviar.");
      return;
    }

    setBusyId(msg.id);
    setError(null);
    setSuccess(null);
    try {
      const supabase = createClient();
      const nowIso = new Date().toISOString();
      const { error: updErr } = await supabase
        .from("support_messages")
        .update({
          admin_reply: reply,
          status: "answered",
          replied_by: adminUserId,
          replied_at: nowIso,
        })
        .eq("id", msg.id);

      if (updErr) {
        setError("Erro ao responder: " + updErr.message);
        return;
      }

      if (msg.user_id) {
        await supabase.from("notifications").insert({
          user_id: msg.user_id,
          title: `Resposta da AXPET: ${msg.subject}`,
          body: reply.slice(0, 180),
          link_url: "/contato",
        });
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? { ...m, status: "answered", admin_reply: reply, replied_at: nowIso }
            : m
        )
      );
      setReplyDraft((prev) => ({ ...prev, [msg.id]: "" }));
      setSuccess("Resposta salva e usuário notificado!");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: `Todas (${messages.length})` },
              {
                id: "open",
                label: `Abertas (${messages.filter((m) => m.status === "open").length})`,
              },
              { id: "answered", label: "Respondidas" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer",
                statusFilter === f.id
                  ? "bg-[#5B1A7E] text-white"
                  : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-9 rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs font-bold text-[#5B1A7E]"
        >
          <option value="all">Todos os tipos</option>
          <option value="sugestao">Somente Sugestões</option>
          <option value="duvida">Dúvidas</option>
          <option value="problema_tecnico">Problemas técnicos</option>
          <option value="parceria">Parcerias</option>
          <option value="reclamacao">Reclamações</option>
        </select>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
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

      {filtered.length === 0 ? (
        <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
          <MessageSquareHeart className="mx-auto mb-2 h-8 w-8 text-[#5B1A7E]/30" />
          Nenhuma mensagem encontrada neste filtro.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => (
            <div key={m.id} className="card-axpet space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                    {CAT_LABELS[m.category] ?? m.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      m.status === "answered"
                        ? "bg-[#22A861]/15 text-[#22A861]"
                        : "bg-[#FFB800]/20 text-[#9A6B00]"
                    }`}
                  >
                    {m.status === "answered" ? "Respondida" : "Aberta"}
                  </span>
                </div>
                <span className="text-xs text-[#6E6A78]">
                  {new Date(m.created_at).toLocaleString("pt-BR")}
                </span>
              </div>

              <div>
                <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                  {m.subject}
                </h3>
                <p className="text-xs font-semibold text-[#6E6A78]">
                  De: <strong>{m.name}</strong> ({m.email})
                </p>
              </div>

              <p className="rounded-xl bg-[#FBF8FD] p-3 text-sm whitespace-pre-line text-[#2B2B33]">
                {m.message}
              </p>

              {m.admin_reply ? (
                <div className="rounded-xl border border-[#22A861]/30 bg-[#22A861]/10 p-3 text-xs text-[#197A46]">
                  <p className="font-extrabold">Resposta enviada:</p>
                  <p className="mt-1 whitespace-pre-line">{m.admin_reply}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={replyDraft[m.id] ?? ""}
                    onChange={(e) =>
                      setReplyDraft((prev) => ({
                        ...prev,
                        [m.id]: e.target.value,
                      }))
                    }
                    placeholder="Escreva a resposta para o usuário..."
                    className="h-10 flex-1 rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-xs focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="sm"
                    loading={busyId === m.id}
                    onClick={() => handleReply(m)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Responder
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

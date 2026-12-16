"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  MessageCircle,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export interface UserSupportMessage {
  id: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  duvida: "Dúvida",
  sugestao: "Sugestão de melhoria",
  reclamacao: "Reclamação",
  parceria: "Parceria / Comercial",
  problema_tecnico: "Problema técnico",
};

export function ContactForm({
  userId,
  defaultName,
  defaultEmail,
  initialMessages,
}: {
  userId: string | null;
  defaultName: string;
  defaultEmail: string;
  initialMessages: UserSupportMessage[];
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [category, setCategory] = useState<string>("sugestao");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<UserSupportMessage[]>(initialMessages);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Informe seu nome.");
      return;
    }
    if (!email.includes("@")) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (subject.trim().length < 3) {
      setError("Informe um assunto para sua mensagem.");
      return;
    }
    if (message.trim().length < 10) {
      setError("Escreva sua mensagem ou sugestão com pelo menos 10 caracteres.");
      return;
    }

    setSending(true);
    try {
      const supabase = createClient();
      const { data: created, error: insErr } = await supabase
        .from("support_messages")
        .insert({
          user_id: userId,
          name: name.trim(),
          email: email.trim(),
          category,
          subject: subject.trim(),
          message: message.trim(),
          status: "open",
        })
        .select(
          "id, category, subject, message, status, admin_reply, replied_at, created_at"
        )
        .maybeSingle();

      if (insErr) {
        setError("Não foi possível enviar sua mensagem: " + insErr.message);
        return;
      }

      if (created && userId) {
        setHistory((prev) => [created as UserSupportMessage, ...prev]);
      }
      setSubject("");
      setMessage("");
      setSuccess(
        "Mensagem enviada com sucesso! Nossa equipe AXPET vai analisar e responder em breve."
      );
    } catch {
      setError("Erro de conexão ao enviar mensagem.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="card-axpet p-6 sm:p-8">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <Lightbulb className="h-5 w-5 text-[#FF7A00]" />
          Enviar mensagem ou sugestão
        </h2>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
          >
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Seu nome *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como podemos chamar você?"
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Seu e-mail *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Tipo de contato *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              >
                <option value="sugestao">Sugestão de melhoria</option>
                <option value="duvida">Dúvida sobre a plataforma</option>
                <option value="problema_tecnico">Problema técnico</option>
                <option value="parceria">Parceria / Comercial</option>
                <option value="reclamacao">Reclamação</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Assunto *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex.: Sugestão de filtro por raça na loja"
                className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Mensagem *
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Conte com detalhes sua sugestão, dúvida ou ocorrência..."
              className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>

          <Button type="submit" size="lg" loading={sending}>
            <Send className="h-4 w-4" />
            Enviar para a equipe AXPET
          </Button>
        </form>
      </section>

      {userId && history.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
            <MessageCircle className="h-5 w-5 text-[#FF7A00]" />
            Minhas mensagens enviadas ({history.length})
          </h2>
          <div className="space-y-3">
            {history.map((m) => (
              <div key={m.id} className="card-axpet space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                      {CATEGORY_LABELS[m.category] ?? m.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        m.status === "answered"
                          ? "bg-[#22A861]/15 text-[#22A861]"
                          : m.status === "closed"
                          ? "bg-[#6E6A78]/15 text-[#6E6A78]"
                          : "bg-[#FFB800]/20 text-[#9A6B00]"
                      }`}
                    >
                      {m.status === "answered"
                        ? "Respondida"
                        : m.status === "closed"
                        ? "Encerrada"
                        : "Aguardando resposta"}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#6E6A78]">
                    {new Date(m.created_at).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <p className="font-display text-base font-extrabold text-[#5B1A7E]">
                  {m.subject}
                </p>
                <p className="text-xs whitespace-pre-line text-[#2B2B33]">
                  {m.message}
                </p>
                {m.admin_reply && (
                  <div className="rounded-xl border border-[#22A861]/30 bg-[#22A861]/10 p-3 text-xs text-[#197A46]">
                    <p className="font-extrabold">Resposta da equipe AXPET:</p>
                    <p className="mt-1 whitespace-pre-line">{m.admin_reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

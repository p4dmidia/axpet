"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Send, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface AdminCarameloLogRow {
  id: string;
  question: string;
  answer: string;
  query_used: string;
  was_blocked: boolean;
  created_at: string;
}

const QUICK_PROMPTS = [
  "Resumo geral da plataforma",
  "Como está o faturamento e as taxas do ecossistema?",
  "Situação do Programa de Parceiros e comissões",
  "Quantos eventos e ingressos temos?",
  "Assinaturas recorrentes, Clube AXPet e Ofertas Relâmpago (Black Pet)",
  "Quais são as pendências de aprovação e suporte?",
];

export function CarameloAdminChat({
  initialLogs,
}: {
  initialLogs: AdminCarameloLogRow[];
}) {
  const [logs, setLogs] = useState<AdminCarameloLogRow[]>(initialLogs);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/caramelo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao consultar Caramelo Admin.");
        return;
      }
      if (data.log) {
        setLogs((prev) => [data.log as AdminCarameloLogRow, ...prev]);
      }
      setQuestion("");
    } catch {
      setError("Erro de conexão ao consultar Caramelo Admin.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    ask(question);
  }

  return (
    <div className="space-y-5">
      {/* Banner permanente das Regras de Segurança */}
      <div className="rounded-2xl border-2 border-[#5B1A7E]/25 bg-[#FBF8FD] p-4 text-xs text-[#3D0F57] space-y-1.5">
        <p className="flex items-center gap-1.5 font-extrabold text-[#5B1A7E]">
          <ShieldCheck className="h-4 w-4 text-[#22A861]" />
          Regras de Segurança do Caramelo Admin (Somente Leitura)
        </p>
        <p>
          <strong>Permitido:</strong> indicadores agregados da operação
          (faturamento, taxas, parceiros, eventos, assinaturas, cadastros e
          pendências de moderação).
        </p>
        <p>
          <strong>Bloqueado automaticamente:</strong> código-fonte, tecnologias,
          estrutura do banco de dados, chaves de API, senhas, dados pessoais
          sensíveis (CPF/cartão/contatos individuais), alterações/exclusões no
          banco e assuntos fora da gestão AXPet.
        </p>
      </div>

      {/* Atalhos rápidos */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => ask(prompt)}
            className="rounded-full border border-[#5B1A7E]/20 bg-white px-3.5 py-1.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Campo de pergunta */}
      <form onSubmit={handleSubmit} className="card-axpet flex gap-2 p-4">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Pergunte sobre faturamento, parceiros, eventos, pendências..."
          className="h-11 flex-1 rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
        />
        <Button type="submit" size="lg" loading={sending}>
          <Send className="h-4 w-4" />
          Consultar
        </Button>
      </form>

      {/* Histórico persistente */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
          Histórico de Consultas ({logs.length})
        </h3>
        {logs.length === 0 ? (
          <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
            Nenhuma consulta feita ainda. Clique em um dos atalhos acima ou faça
            sua pergunta!
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((item) => (
              <div key={item.id} className="card-axpet space-y-2.5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-[#5B1A7E]">
                    Você: {item.question}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      item.was_blocked
                        ? "bg-[#E5484D]/15 text-[#E5484D]"
                        : "bg-[#22A861]/15 text-[#197A46]"
                    }`}
                  >
                    {item.was_blocked
                      ? "Bloqueado por segurança"
                      : `Consulta: ${item.query_used}`}
                  </span>
                </div>
                <div
                  className={`whitespace-pre-line rounded-2xl p-3.5 text-xs leading-relaxed ${
                    item.was_blocked
                      ? "border border-[#E5484D]/25 bg-[#E5484D]/5 text-[#B42329] font-semibold"
                      : "bg-[#FBF8FD] text-[#2B2B33]"
                  }`}
                >
                  {item.was_blocked && (
                    <ShieldAlert className="mr-1.5 inline h-4 w-4 align-text-bottom" />
                  )}
                  {item.answer}
                </div>
                <p className="text-[10px] text-[#6E6A78]">
                  {new Date(item.created_at).toLocaleString("pt-BR")}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

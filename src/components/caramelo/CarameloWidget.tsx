"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Compass,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { CarameloRecommendation } from "@/app/api/caramelo/route";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  recommendations?: CarameloRecommendation[];
  vetAlert?: boolean;
}

const QUICK_PROMPTS = [
  "Quero agendar banho e tosa",
  "Meu pet está vomitando",
  "Indique ração ou petisco",
  "Preciso de um passeador",
];

export function CarameloWidget({
  welcomeMessage,
  isLoggedIn = false,
}: {
  welcomeMessage: string;
  isLoggedIn?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        welcomeMessage ||
        "Oi! Eu sou o Caramelo IA 🐾 Como posso ajudar você e seu pet hoje?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, loading]);

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("axpet:open-caramelo", handleOpen);
    return () => window.removeEventListener("axpet:open-caramelo", handleOpen);
  }, []);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/caramelo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              data.error ||
              "Desculpe, tive um probleminha agora. Tente novamente!",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.reply,
            recommendations: data.recommendations ?? [],
            vetAlert: Boolean(data.vetAlert),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sem conexão no momento. Confira sua internet e tente novamente!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-20 z-50 md:right-6 md:bottom-6">
      {open ? (
        <div
          role="dialog"
          aria-label="Chat Caramelo IA"
          className="flex h-[520px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-[24px] border border-[#5B1A7E]/15 bg-white shadow-[0_20px_50px_-10px_rgba(61,15,87,0.35)]"
        >
          {/* Cabeçalho */}
          <div className="bg-brand-purple-gradient flex items-center justify-between px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[#FFB800] bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/caramelo-ia.jpg"
                  alt="Caramelo IA"
                  className="h-full w-full object-cover"
                />
              </span>
              <div>
                <p className="font-display flex items-center gap-1 text-base leading-none font-extrabold">
                  Caramelo IA
                  <Sparkles className="h-3.5 w-3.5 text-[#FFB800]" />
                </p>
                <p className="text-[11px] text-white/80">
                  Assistente virtual AXPET
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar Caramelo IA"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Ações rápidas do Caramelo: Fazer Tour + Biblioteca de Ajuda */}
          <div className="flex items-center gap-1.5 border-b border-[#5B1A7E]/10 bg-white px-3 py-2">
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(new Event("axpet:start-tour"));
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#FFF7EE] border border-[#FF7A00]/30 px-2.5 py-1.5 text-[11px] font-extrabold text-[#D66300] hover:bg-[#FF7A00] hover:text-white transition-colors cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" />
                Fazer tour!
              </button>
            )}
            <Link
              href="/ajuda"
              onClick={() => setOpen(false)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#EFE6F7] px-2.5 py-1.5 text-[11px] font-extrabold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Biblioteca de Ajuda
            </Link>
          </div>

          {/* Mensagens */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FBF8FD] p-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  m.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-sm bg-[#5B1A7E] text-white"
                      : "rounded-bl-sm border border-[#5B1A7E]/10 bg-white text-[#2B2B33] shadow-xs"
                  }`}
                >
                  {m.vetAlert && (
                    <div className="mb-2 flex items-center gap-1.5 rounded-xl bg-[#E5484D]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#E5484D]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Aviso: procure um veterinário!
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>

                {m.recommendations && m.recommendations.length > 0 && (
                  <div className="mt-2 w-[92%] space-y-1.5">
                    {m.recommendations.map((rec, i) => (
                      <Link
                        key={i}
                        href={rec.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#FF7A00]/25 bg-white p-2.5 text-left shadow-xs transition-colors hover:bg-[#FFF7EE]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#5B1A7E]">
                            {rec.title}
                          </p>
                          <p className="truncate text-[10px] text-[#6E6A78]">
                            {rec.subtitle}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FF7A00] px-2.5 py-1 text-[10px] font-bold text-white">
                          {rec.cta}
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-xs font-bold text-[#6E6A78]">
                Caramelo está pensando... 🐾
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Sugestões rápidas */}
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-[#5B1A7E]/10 bg-white px-3 py-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-full bg-[#EFE6F7] px-2.5 py-1 text-[11px] font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Campo de mensagem */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#5B1A7E]/10 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte ao Caramelo IA..."
              className="h-10 flex-1 rounded-full border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-xs focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Enviar mensagem"
              className="bg-brand-orange-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir chat com Caramelo IA"
          className="bg-brand-orange-gradient group flex h-14 items-center gap-2.5 rounded-full pr-5 pl-2 text-white shadow-[0_10px_28px_-4px_rgba(255,122,0,0.65)] transition-transform hover:scale-105 cursor-pointer"
        >
          <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/caramelo-ia.jpg"
              alt="Caramelo IA"
              className="h-full w-full object-cover"
            />
          </span>
          <span className="font-display text-sm font-extrabold">
            Caramelo IA
          </span>
        </button>
      )}
    </div>
  );
}

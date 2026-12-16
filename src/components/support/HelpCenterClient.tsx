"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ChevronDown,
  Compass,
  HelpCircle,
  MessageSquareHeart,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface HelpArticleItem {
  id: string;
  audience: "all" | "tutor" | "provider" | "company";
  category: string;
  question: string;
  answer: string;
}

const AUDIENCE_TABS: {
  id: "all" | "tutor" | "provider" | "company";
  label: string;
}[] = [
  { id: "all", label: "Todos" },
  { id: "tutor", label: "Para Tutores" },
  { id: "provider", label: "Para Profissionais" },
  { id: "company", label: "Para Empresas / Petshops" },
];

export function HelpCenterClient({
  articles,
  defaultAudience,
  isLoggedIn,
}: {
  articles: HelpArticleItem[];
  defaultAudience: "all" | "tutor" | "provider" | "company";
  isLoggedIn: boolean;
}) {
  const [audience, setAudience] = useState(defaultAudience);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(articles[0]?.id ?? null);

  const filtered = useMemo(() => {
    const norm = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const q = norm(query.trim());

    return articles.filter((a) => {
      if (audience !== "all" && a.audience !== "all" && a.audience !== audience) {
        return false;
      }
      if (q) {
        const hay = norm(`${a.category} ${a.question} ${a.answer}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, audience, query]);

  return (
    <div className="space-y-6">
      <section className="bg-brand-purple-gradient rounded-[24px] p-6 text-white shadow-[0_14px_32px_-8px_rgba(91,26,126,0.3)] sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <HelpCircle className="h-3.5 w-3.5 text-[#FFB800]" />
              Biblioteca de Ajuda AXPET
            </span>
            <h1 className="font-display mt-2 text-3xl font-extrabold">
              Como podemos ajudar você?
            </h1>
            <p className="mt-1 max-w-xl text-sm text-white/85">
              Encontre respostas rápidas para o seu perfil ou inicie o tour
              guiado pelas telas da plataforma.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isLoggedIn && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new Event("axpet:start-tour"))
                }
                className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-extrabold text-white shadow-md cursor-pointer"
              >
                <Compass className="h-4 w-4" />
                Iniciar Tour Guiado
              </button>
            )}
            <Link
              href="/contato"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-extrabold text-[#5B1A7E] hover:bg-[#EFE6F7]"
            >
              <MessageSquareHeart className="h-4 w-4 text-[#FF7A00]" />
              Fale Conosco
            </Link>
          </div>
        </div>
      </section>

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar dúvida (ex.: carteirinha, co-tutor, almoço, aplicativo)..."
            className="h-11 w-full rounded-full border border-[#5B1A7E]/15 bg-white pr-10 pl-11 text-sm focus:border-[#FF7A00] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[#6E6A78] hover:bg-[#EFE6F7] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {AUDIENCE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAudience(t.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                audience === t.id
                  ? "bg-[#5B1A7E] text-white"
                  : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
          Nenhum artigo encontrado para essa busca.{" "}
          <Link href="/contato" className="font-bold text-[#FF7A00] underline">
            Envie sua dúvida no Fale Conosco!
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="card-axpet overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left cursor-pointer hover:bg-[#FBF8FD]"
                >
                  <div>
                    <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[10px] font-bold text-[#5B1A7E]">
                      {item.category}
                    </span>
                    <p className="font-display mt-1 text-base font-extrabold text-[#5B1A7E]">
                      {item.question}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 shrink-0 text-[#FF7A00] transition-transform",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#5B1A7E]/10 bg-[#FBF8FD] px-4 py-3.5 text-sm leading-relaxed text-[#2B2B33]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="card-axpet flex flex-col items-start justify-between gap-4 border-2 border-[#FF7A00]/25 bg-[#FFF7EE] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-lg font-extrabold text-[#5B1A7E]">
            Não encontrou o que procurava ou tem uma sugestão?
          </p>
          <p className="text-xs text-[#6E6A78]">
            Fale diretamente com a equipe AXPET ou pergunte ao Caramelo IA no
            canto inferior direito!
          </p>
        </div>
        <Link
          href="/contato"
          className="bg-brand-orange-gradient inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-xs font-bold text-white"
        >
          <MessageSquareHeart className="h-4 w-4" />
          Ir para Fale Conosco
        </Link>
      </div>
    </div>
  );
}

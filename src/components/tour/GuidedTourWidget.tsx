"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type TourRole = "tutor" | "provider" | "company";

interface TourStep {
  title: string;
  description: string;
  href: string;
  cta: string;
}

const TOURS: Record<TourRole, { label: string; steps: TourStep[] }> = {
  tutor: {
    label: "Tour do Tutor",
    steps: [
      {
        title: "1. Descubra serviços perto de você",
        description:
          "Na Home e em Buscar, ative sua localização para encontrar veterinários, banho e tosa, passeadores e petshops ordenados pela distância em km.",
        href: "/servicos",
        cta: "Abrir Busca",
      },
      {
        title: "2. Cadastre seus pets e prontuário privado",
        description:
          "Crie a página do seu pet com foto, vacinas, vermífugos, exames em PDF e convide seu cônjuge ou familiar como co-tutor!",
        href: "/perfil/pets",
        cta: "Ir para Meus Pets",
      },
      {
        title: "3. Agende serviços e compre na Loja",
        description:
          "Escolha horários livres sem conflito em Minha Agenda e compre rações, petiscos e acessórios direto das empresas parceiras.",
        href: "/loja",
        cta: "Ver Loja Pet",
      },
      {
        title: "4. Participe da Rede Social e Comunidade Pet",
        description:
          "Poste fotos e stories do seu pet no Feed e participe da Comunidade Pet para doações, achados e perdidos e dicas!",
        href: "/comunidade",
        cta: "Abrir Comunidade",
      },
    ],
  },
  provider: {
    label: "Tour do Profissional",
    steps: [
      {
        title: "1. Cadastre seus serviços",
        description:
          "No Painel Profissional → Serviços, cadastre seus serviços com preço, duração e se atende em domicílio. Use os filtros internos para gerenciar tudo rápido.",
        href: "/painel/servicos",
        cta: "Ir para Serviços",
      },
      {
        title: "2. Configure seus horários (com almoço)",
        description:
          "Em Horários, marque se fecha para o almoço para configurar 2 turnos por dia e adicione folgas/bloqueios pontuais.",
        href: "/painel/horarios",
        cta: "Abrir Horários",
      },
      {
        title: "3. Gerencie a Agenda e o Prontuário",
        description:
          "Confirme e conclua agendamentos em Agenda, veja alertas de saúde do pet e registre remédios ou procedimentos na ficha dele.",
        href: "/painel/agenda",
        cta: "Abrir Agenda",
      },
      {
        title: "4. Acompanhe seu Financeiro",
        description:
          "Veja vendas, valores a receber e configure seus dados de recebimento na aba Financeiro.",
        href: "/painel/financeiro",
        cta: "Abrir Financeiro",
      },
    ],
  },
  company: {
    label: "Tour da Empresa / Petshop",
    steps: [
      {
        title: "1. Organize Serviços e Equipe",
        description:
          "Cadastre os serviços do petshop/clínica e adicione seus funcionários na aba Equipe para cada um ter sua própria agenda sem conflitos.",
        href: "/painel/servicos",
        cta: "Abrir Serviços",
      },
      {
        title: "2. Cadastre produtos na sua Loja",
        description:
          "Na aba Produtos, adicione rações, brinquedos e acessórios com foto, estoque e preço promocional para vender no E-commerce AXPET.",
        href: "/painel/produtos",
        cta: "Abrir Produtos",
      },
      {
        title: "3. Configure Horários e Intervalo de Almoço",
        description:
          "Defina expediente corrido ou 2 turnos com intervalo de almoço em Horários para os tutores agendarem apenas quando a loja estiver aberta.",
        href: "/painel/horarios",
        cta: "Abrir Horários",
      },
      {
        title: "4. Acompanhe Agenda, Pedidos e Financeiro",
        description:
          "Gerencie atendimentos (lançando procedimentos na ficha do pet), pedidos da loja e repasses financeiros no seu Painel.",
        href: "/painel/pedidos",
        cta: "Ver Pedidos",
      },
    ],
  },
};

export function GuidedTourWidget({
  userId,
  tourRole,
  alreadyCompleted,
}: {
  userId: string;
  tourRole: TourRole;
  alreadyCompleted: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(!alreadyCompleted);
  const [stepIdx, setStepIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const tour = TOURS[tourRole];
  const currentStep = tour.steps[stepIdx];
  const isLast = stepIdx === tour.steps.length - 1;

  useEffect(() => {
    const handleStart = () => {
      setStepIdx(0);
      setOpen(true);
    };
    window.addEventListener("axpet:start-tour", handleStart);
    return () => window.removeEventListener("axpet:start-tour", handleStart);
  }, []);

  if (!open || pathname?.startsWith("/admin")) {
    return null;
  }

  async function persistProgress(dismissed: boolean) {
    setSaving(true);
    try {
      const supabase = createClient();
      await supabase.from("user_tour_progress").upsert({
        user_id: userId,
        tour_key: tourRole,
        dismissed,
        completed_at: dismissed ? null : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } catch {
      // ignora erro temporário
    } finally {
      setSaving(false);
      setOpen(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tour.label}
      className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 p-4 sm:items-center"
    >
      <div className="card-axpet w-full max-w-md space-y-4 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#FFB800] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/caramelo-ia.jpg"
                alt="Caramelo IA"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF7A00] uppercase">
                <Compass className="h-3.5 w-3.5" />
                {tour.label} • Passo {stepIdx + 1} de {tour.steps.length}
              </p>
              <h2 className="font-display text-lg leading-tight font-extrabold text-[#5B1A7E]">
                {currentStep.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => persistProgress(true)}
            aria-label="Pular tour"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#2B2B33]">
          {currentStep.description}
        </p>

        {/* Barra de progresso */}
        <div className="flex gap-1.5">
          {tour.steps.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                i <= stepIdx ? "bg-[#FF7A00]" : "bg-[#EFE6F7]"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Link
            href={currentStep.href}
            onClick={() => setOpen(false)}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-[#EFE6F7] px-3.5 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
          >
            {currentStep.cta}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#5B1A7E]/20 px-3.5 text-xs font-bold text-[#5B1A7E] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => persistProgress(false)}
                className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold text-white shadow-sm cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                Concluir tour
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1 rounded-full px-4 text-xs font-extrabold text-white shadow-sm cursor-pointer"
              >
                Próximo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

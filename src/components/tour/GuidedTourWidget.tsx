"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type TourRole = "tutor" | "provider" | "company" | "admin";

interface TourStep {
  title: string;
  description: string;
  href: string;
}

const TOURS: Record<
  TourRole,
  { label: string; welcomeSubtitle: string; steps: TourStep[] }
> = {
  tutor: {
    label: "Tour do Tutor",
    welcomeSubtitle:
      "Vou te levar por cada tela principal da AXPET para você aproveitar tudo com seu pet. Você pode pausar a qualquer momento para preencher seus dados e retomar de onde parou!",
    steps: [
      {
        title: "1. Descubra serviços perto de você",
        description:
          "Aqui em Serviços você encontra veterinários, banho e tosa, passeadores e petshops por filtro, mapa ou distância em km. Pause se quiser explorar!",
        href: "/servicos",
      },
      {
        title: "2. Cadastre seus pets e prontuário privado",
        description:
          "Aqui em Meus Pets você cadastra cada pet com foto, vacinas, vermífugos, exames em PDF e pode convidar seu cônjuge ou familiar como co-tutor.",
        href: "/perfil/pets",
      },
      {
        title: "3. Loja Pet, Cashback e Assinaturas",
        description:
          "Na Loja AXPET você compra rações, petiscos e acessórios, pode assinar entregas recorrentes (15/30/45/60 dias) e acumular pontos ou cashback.",
        href: "/loja",
      },
      {
        title: "4. Minha Carteira e Clube AXPet",
        description:
          "Aqui na Carteira ficam seus saldos de Cashback e Pontos por loja e a assinatura do Clube de Descontos AXPet.",
        href: "/carteira",
      },
      {
        title: "5. Comunidade Pet e Eventos",
        description:
          "Na Comunidade Pet você interage com outros tutores, anuncia doações ou achados e perdidos e garante ingressos em QR Code para Eventos Pet!",
        href: "/comunidade",
      },
    ],
  },
  provider: {
    label: "Tour do Profissional",
    welcomeSubtitle:
      "Vou te guiar pelas telas do seu Painel Profissional. Você pode pausar em qualquer passo para cadastrar seus serviços ou horários e depois retomar de onde parou!",
    steps: [
      {
        title: "1. Cadastre seus serviços",
        description:
          "Aqui em Serviços você cadastra cada serviço com preço, duração e se atende em domicílio. Clique em 'Cadastrar serviço' se quiser pausar e criar agora!",
        href: "/painel/servicos",
      },
      {
        title: "2. Configure seus horários (com almoço)",
        description:
          "Aqui em Horários você define seus dias de atendimento, marca se fecha para o almoço (2 turnos) e adiciona folgas ou bloqueios.",
        href: "/painel/horarios",
      },
      {
        title: "3. Gerencie Agenda e Prontuário do Pet",
        description:
          "Aqui em Agenda você confirma e conclui atendimentos, vê alertas de saúde do pet e pode lançar procedimentos ou remédios direto na ficha dele.",
        href: "/painel/agenda",
      },
      {
        title: "4. Financeiro e Anúncios por Créditos",
        description:
          "Aqui no Financeiro você acompanha seus repasses líquidos. E na aba Anúncios você pode impulsionar seu perfil na Home e no topo da Busca!",
        href: "/painel/financeiro",
      },
    ],
  },
  company: {
    label: "Tour da Empresa / Petshop",
    welcomeSubtitle:
      "Vou te mostrar cada tela do Painel da sua Empresa. Pode pausar o tour em qualquer tela para já configurar sua loja e retomar de onde parou!",
    steps: [
      {
        title: "1. Personalize sua Página, Frete e Fidelidade",
        description:
          "Aqui em Minha Página você ajusta logo/capa, configura frete próprio, frete grátis, entrega rápida Uber/99 e ativa Pontos, Cashback ou Clube AXPet.",
        href: "/painel/perfil",
      },
      {
        title: "2. Cadastre Serviços e Equipe",
        description:
          "Aqui em Serviços você cadastra os atendimentos da loja/clínica, e na aba Equipe adiciona funcionários com agendas independentes.",
        href: "/painel/servicos",
      },
      {
        title: "3. Cadastre Produtos, Assinaturas e Black Pet",
        description:
          "Aqui em Produtos você cadastra itens da sua loja, ativa compra recorrente (assinatura) e inclui ofertas na vitrine Black Pet.",
        href: "/painel/produtos",
      },
      {
        title: "4. Configure Horários (com almoço)",
        description:
          "Aqui em Horários você define expediente corrido ou 2 turnos com intervalo de almoço para evitar agendamentos fora do horário.",
        href: "/painel/horarios",
      },
      {
        title: "5. Pedidos, Anúncios e Financeiro",
        description:
          "Aqui em Pedidos você acompanha as vendas da loja. Use a aba Anúncios para destacar sua marca e Financeiro para ver seus repasses!",
        href: "/painel/pedidos",
      },
    ],
  },
  admin: {
    label: "Tour do Administrador",
    welcomeSubtitle:
      "Vou te guiar pelas principais telas do Painel Administrativo da AXPET. Você pode pausar em qualquer passo para configurar ou moderar algo e retomar de onde parou!",
    steps: [
      {
        title: "1. Visão Geral da Plataforma",
        description:
          "Aqui na Visão Geral você acompanha os números principais da AXPET: tutores, pets, profissionais, pedidos, agendamentos e alertas pendentes.",
        href: "/admin",
      },
      {
        title: "2. Aprovações de Empresas e Profissionais",
        description:
          "Aqui em Aprovações você analisa novos cadastros de profissionais e petshops, valida dados e CNPJ/CNAE, e aprova ou recusa em um clique.",
        href: "/admin/aprovacoes",
      },
      {
        title: "3. Parceiros (Exército AXPet) e Comissões",
        description:
          "Aqui em Parceiros você aprova influenciadores/embaixadores, acompanha a árvore de indicações em 3 níveis e marca comissões como pagas.",
        href: "/admin/parceiros",
      },
      {
        title: "4. Eventos Pet, Comunidade e Suporte",
        description:
          "Nas abas Eventos, Comunidade, Denúncias e Fale Conosco você aprova eventos com ingressos QR Code, modera publicações e responde chamados dos usuários.",
        href: "/admin/suporte",
      },
      {
        title: "5. Anúncios, Créditos e Banners da Home",
        description:
          "Aqui em Anúncios você define o preço em créditos/dia (ou 0 = grátis), limite de vagas, frequência no feed e pacotes à venda. Em Banners Home você gerencia os slides principais.",
        href: "/admin/anuncios",
      },
      {
        title: "6. Base de Conhecimento do Caramelo IA",
        description:
          "Aqui em Caramelo IA você cadastra textos ou PDFs com regras e informações da AXPET que a IA usa para responder clientes. Na aba Caramelo Admin você consulta métricas em linguagem natural.",
        href: "/admin/caramelo",
      },
      {
        title: "7. Configurações Gerais e Relatórios",
        description:
          "Aqui em Configurações você ajusta taxas da plataforma, percentuais do MMN (até 10%), prazos, links do TelePet/Revista e aprovação automática. Em Relatórios exporta os dados.",
        href: "/admin/configuracoes",
      },
    ],
  },
};

export function GuidedTourWidget({
  userId,
  userName,
  tourRole,
  alreadyCompleted,
}: {
  userId: string;
  userName: string;
  tourRole: TourRole;
  alreadyCompleted: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // mode: "closed" | "welcome" | "active" | "paused"
  const [mode, setMode] = useState<"closed" | "welcome" | "active" | "paused">(
    alreadyCompleted ? "closed" : "welcome"
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [pendingStepIdx, setPendingStepIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const tour = TOURS[tourRole];
  const currentStep = tour.steps[stepIdx];
  const isLast = stepIdx === tour.steps.length - 1;
  const firstName =
    (userName || "").trim().split(" ")[0] ||
    (tourRole === "admin" ? "Admin" : "Tutor");

  // Pré-carrega as rotas do tour em segundo plano para a navegação ficar instantânea
  useEffect(() => {
    if (mode === "welcome" || mode === "active") {
      for (const s of tour.steps) {
        router.prefetch(s.href);
      }
    }
  }, [mode, tour.steps, router]);

  // Só muda o conteúdo do tour DEPOIS que a nova tela realmente carregou
  useEffect(() => {
    if (pendingStepIdx === null) return;
    const target = tour.steps[pendingStepIdx];
    if (target && pathname === target.href) {
      setStepIdx(pendingStepIdx);
      setMode("active");
      setPendingStepIdx(null);
    }
  }, [pathname, pendingStepIdx, tour.steps]);

  useEffect(() => {
    const handleStart = () => {
      setStepIdx(0);
      setPendingStepIdx(null);
      setMode("welcome");
    };
    window.addEventListener("axpet:start-tour", handleStart);
    return () => window.removeEventListener("axpet:start-tour", handleStart);
  }, []);

  if (mode === "closed") {
    return null;
  }
  if (tourRole !== "admin" && pathname?.startsWith("/admin")) {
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
      setMode("closed");
    }
  }

  function goToStep(nextIdx: number) {
    const target = tour.steps[nextIdx];
    if (!target || pendingStepIdx !== null) return;
    if (pathname === target.href) {
      setStepIdx(nextIdx);
      setMode("active");
      return;
    }
    setPendingStepIdx(nextIdx);
    router.push(target.href);
  }

  function handleResume() {
    const target = tour.steps[stepIdx];
    if (!target) return;
    if (pathname === target.href) {
      setMode("active");
      return;
    }
    setPendingStepIdx(stepIdx);
    router.push(target.href);
  }

  // Estado PAUSADO: pílula discreta no canto inferior esquerdo para retomar de onde parou
  if (mode === "paused") {
    return (
      <div className="fixed bottom-20 left-4 z-[65] flex items-center gap-1.5 rounded-full border-2 border-[#FFB800] bg-[#5B1A7E] py-1.5 pr-2 pl-3 text-white shadow-xl md:bottom-6">
        <button
          type="button"
          onClick={handleResume}
          className="inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer hover:text-[#FFB800]"
        >
          <Play className="h-3.5 w-3.5 fill-current text-[#FFB800]" />
          Retomar tour ({stepIdx + 1}/{tour.steps.length})
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => persistProgress(true)}
          aria-label="Encerrar tour"
          className="ml-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // Passo 0: BOAS-VINDAS personalizadas com o nome do usuário
  if (mode === "welcome") {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Boas-vindas — ${tour.label}`}
        className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 p-4 sm:items-center"
      >
        <div className="card-axpet w-full max-w-md space-y-4 bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#FFB800] bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/caramelo-ia.jpg"
                  alt="Caramelo IA"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FF7A00] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  {tour.label}
                </p>
                <h2 className="font-display text-xl leading-tight font-extrabold text-[#5B1A7E]">
                  Olá, {firstName}! Bem-vindo(a) à AXPET! 🐾
                </h2>
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => persistProgress(true)}
              aria-label="Fechar boas-vindas"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-sm leading-relaxed text-[#2B2B33]">
            {tour.welcomeSubtitle}
          </p>

          <p className="rounded-2xl bg-[#FBF8FD] p-3 text-xs text-[#6E6A78]">
            💡 Depois deste primeiro acesso, você poderá refazer o tour a
            qualquer momento pelo <strong>Caramelo IA</strong> ou pelo ícone de{" "}
            <strong>Suporte</strong> no topo da tela.
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => persistProgress(true)}
              className="inline-flex h-10 items-center rounded-full border border-[#5B1A7E]/20 px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer"
            >
              Agora não
            </button>
            <button
              type="button"
              disabled={pendingStepIdx !== null}
              onClick={() => goToStep(0)}
              className="bg-brand-orange-gradient inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-extrabold text-white shadow-sm cursor-pointer disabled:opacity-70"
            >
              {pendingStepIdx !== null ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Abrindo tela...
                </>
              ) : (
                <>
                  <Compass className="h-4 w-4" />
                  Começar tour guiado
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Passos 1..N: cartão flutuante NÃO-BLOQUEANTE no canto inferior esquerdo,
  // permitindo enxergar e interagir com a tela real atrás!
  return (
    <div
      role="dialog"
      aria-label={tour.label}
      className="fixed right-4 bottom-20 left-4 z-[65] sm:right-auto sm:max-w-md md:bottom-6 md:left-6"
    >
      <div className="card-axpet space-y-3 border-2 border-[#FF7A00]/60 bg-white p-5 shadow-[0_20px_50px_-10px_rgba(61,15,87,0.38)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-[#FFB800] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/caramelo-ia.jpg"
                alt="Caramelo IA"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <p className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#FF7A00] uppercase">
                <Compass className="h-3 w-3" />
                {tour.label} • Passo {stepIdx + 1} de {tour.steps.length}
              </p>
              <h2 className="font-display text-base leading-tight font-extrabold text-[#5B1A7E]">
                {currentStep.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => persistProgress(true)}
            aria-label="Encerrar tour"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#2B2B33]">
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
          <button
            type="button"
            onClick={() => setMode("paused")}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#EFE6F7] px-3 text-[11px] font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
          >
            <Pause className="h-3 w-3" />
            Pausar tour
          </button>

          <div className="flex items-center gap-1.5">
            {stepIdx > 0 && (
              <button
                type="button"
                disabled={pendingStepIdx !== null}
                onClick={() => goToStep(stepIdx - 1)}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#5B1A7E]/20 px-3 text-[11px] font-bold text-[#5B1A7E] cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="h-3 w-3" />
                Voltar
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                disabled={saving || pendingStepIdx !== null}
                onClick={() => persistProgress(false)}
                className="bg-brand-orange-gradient inline-flex h-8 items-center gap-1 rounded-full px-4 text-[11px] font-extrabold text-white shadow-sm cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Concluir tour
              </button>
            ) : (
              <button
                type="button"
                disabled={pendingStepIdx !== null}
                onClick={() => goToStep(stepIdx + 1)}
                className="bg-brand-orange-gradient inline-flex h-8 items-center gap-1 rounded-full px-4 text-[11px] font-extrabold text-white shadow-sm cursor-pointer disabled:opacity-70"
              >
                {pendingStepIdx !== null ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Abrindo...
                  </>
                ) : (
                  <>
                    Próximo
                    <ArrowRight className="h-3 w-3" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

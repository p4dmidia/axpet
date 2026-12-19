"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Lightbulb,
  ListChecks,
  Loader2,
  MapPin,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TOURS, type TourRole } from "@/lib/tour-steps";

function storageKey(userId: string, tourRole: TourRole) {
  return `axpet:tour:${userId}:${tourRole}`;
}

export function GuidedTourWidget({
  userId,
  userName,
  tourRole,
  alreadyCompleted,
  initialStepIndex = 0,
  initialPaused = false,
}: {
  userId: string;
  userName: string;
  tourRole: TourRole;
  alreadyCompleted: boolean;
  initialStepIndex?: number;
  initialPaused?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const tour = TOURS[tourRole];
  const safeInitialIdx = Math.min(
    Math.max(0, initialStepIndex),
    Math.max(0, tour.steps.length - 1)
  );

  const [mode, setMode] = useState<"closed" | "welcome" | "active" | "paused">(
    initialPaused ? "paused" : alreadyCompleted ? "closed" : "welcome"
  );
  const [stepIdx, setStepIdx] = useState(safeInitialIdx);
  const [pendingStepIdx, setPendingStepIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [compact, setCompact] = useState(false);
  const [showIndex, setShowIndex] = useState(false);

  const currentStep = tour.steps[stepIdx] ?? tour.steps[0];
  const isLast = stepIdx === tour.steps.length - 1;
  const firstName =
    (userName || "").trim().split(" ")[0] ||
    (tourRole === "admin" ? "Admin" : "Tutor");

  // Restaura estado pausado salvo localmente (fallback caso o SQL V2 ainda não tenha sido rodado)
  useEffect(() => {
    if (initialPaused) return;
    try {
      const raw = window.sessionStorage.getItem(storageKey(userId, tourRole));
      if (!raw) return;
      const parsed = JSON.parse(raw) as { paused?: boolean; stepIdx?: number };
      if (parsed.paused && typeof parsed.stepIdx === "number") {
        const clamped = Math.min(
          Math.max(0, parsed.stepIdx),
          tour.steps.length - 1
        );
        setStepIdx(clamped);
        setMode("paused");
      }
    } catch {
      // ignora erro de storage
    }
  }, [userId, tourRole, initialPaused, tour.steps.length]);

  // Pré-carrega as rotas do tour em segundo plano para navegação rápida
  useEffect(() => {
    if (mode === "welcome" || mode === "active") {
      for (const s of tour.steps) {
        router.prefetch(s.href);
      }
    }
  }, [mode, tour.steps, router]);

  // Só muda o passo exibido DEPOIS que a nova tela realmente carregou
  useEffect(() => {
    if (pendingStepIdx === null) return;
    const target = tour.steps[pendingStepIdx];
    if (target && pathname === target.href) {
      setStepIdx(pendingStepIdx);
      setMode("active");
      setShowIndex(false);
      setPendingStepIdx(null);
    }
  }, [pathname, pendingStepIdx, tour.steps]);

  useEffect(() => {
    const handleStart = () => {
      setStepIdx(0);
      setPendingStepIdx(null);
      setShowIndex(false);
      setCompact(false);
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

  function saveLocalPause(paused: boolean, idx: number) {
    try {
      if (paused) {
        window.sessionStorage.setItem(
          storageKey(userId, tourRole),
          JSON.stringify({ paused: true, stepIdx: idx })
        );
      } else {
        window.sessionStorage.removeItem(storageKey(userId, tourRole));
      }
    } catch {
      // ignora erro de storage
    }
  }

  async function persistProgress(options: {
    dismissed: boolean;
    completed?: boolean;
    paused?: boolean;
    stepIndex?: number;
  }) {
    setSaving(true);
    const idx = options.stepIndex ?? stepIdx;
    saveLocalPause(Boolean(options.paused), idx);
    try {
      const supabase = createClient();
      const payload = {
        user_id: userId,
        tour_key: tourRole,
        dismissed: options.dismissed,
        completed_at: options.completed ? new Date().toISOString() : null,
        last_step_index: idx,
        is_paused: Boolean(options.paused),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("user_tour_progress")
        .upsert(payload, { onConflict: "user_id,tour_key" });
      // Fallback caso as colunas novas ainda não existam no banco
      if (error) {
        console.error(
          "[GuidedTourWidget] Falha ao salvar progresso completo do tour:",
          error
        );
        const { error: fallbackErr } = await supabase
          .from("user_tour_progress")
          .upsert(
            {
              user_id: userId,
              tour_key: tourRole,
              dismissed: options.dismissed,
              completed_at: options.completed ? new Date().toISOString() : null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,tour_key" }
          );
        if (fallbackErr) {
          console.error(
            "[GuidedTourWidget] Falha no fallback de user_tour_progress:",
            fallbackErr
          );
        }
      }
    } catch (err) {
      console.error("[GuidedTourWidget] Erro inesperado ao salvar tour:", err);
    } finally {
      setSaving(false);
      if (!options.paused) {
        setMode("closed");
      }
    }
  }

  function handlePause() {
    setMode("paused");
    setShowIndex(false);
    void persistProgress({
      dismissed: false,
      completed: false,
      paused: true,
      stepIndex: stepIdx,
    });
  }

  function goToStep(nextIdx: number) {
    const target = tour.steps[nextIdx];
    if (!target || pendingStepIdx !== null) return;
    saveLocalPause(false, nextIdx);
    setShowIndex(false);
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
    saveLocalPause(false, stepIdx);
    // Atualiza is_paused = false em segundo plano
    void (async () => {
      try {
        const supabase = createClient();
        await supabase
          .from("user_tour_progress")
          .update({ is_paused: false, updated_at: new Date().toISOString() })
          .eq("user_id", userId)
          .eq("tour_key", tourRole);
      } catch {
        // ignora
      }
    })();

    if (pathname === target.href) {
      setMode("active");
      return;
    }
    setPendingStepIdx(stepIdx);
    router.push(target.href);
  }

  // Estado PAUSADO: pílula discreta no canto inferior esquerdo para retomar exatamente de onde parou
  if (mode === "paused") {
    return (
      <div className="fixed bottom-20 left-4 z-[65] flex items-center gap-1.5 rounded-full border-2 border-[#FFB800] bg-[#5B1A7E] py-1.5 pr-2 pl-3 text-white shadow-xl md:bottom-6">
        <button
          type="button"
          onClick={handleResume}
          className="inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer hover:text-[#FFB800]"
        >
          <Play className="h-3.5 w-3.5 fill-current text-[#FFB800]" />
          <span>
            Retomar tour ({stepIdx + 1}/{tour.steps.length} —{" "}
            {currentStep.shortLabel})
          </span>
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => persistProgress({ dismissed: true })}
          aria-label="Encerrar tour"
          className="ml-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // Passo 0: BOAS-VINDAS personalizadas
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
                  {tour.label} ({tour.steps.length} telas)
                </p>
                <h2 className="font-display text-xl leading-tight font-extrabold text-[#5B1A7E]">
                  Olá, {firstName}! Bem-vindo(a) à AXPET! 🐾
                </h2>
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => persistProgress({ dismissed: true })}
              aria-label="Fechar boas-vindas"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-sm leading-relaxed text-[#2B2B33]">
            {tour.welcomeSubtitle}
          </p>

          <div className="space-y-1.5 rounded-2xl bg-[#FBF8FD] p-3 text-xs text-[#5B1A7E]">
            <p className="font-bold">✨ O que você vai ver em cada tela:</p>
            <ul className="list-disc space-y-0.5 pl-4 text-[#6E6A78]">
              <li>O que é a tela e para que ela serve</li>
              <li>Passo a passo de como preencher ou usar</li>
              <li>Exemplo prático pronto para se inspirar</li>
              <li>
                Botão <strong>Pausar</strong> para fazer a tarefa na hora e{" "}
                <strong>Retomar</strong> exatamente de onde parou
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => persistProgress({ dismissed: true })}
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

  // Passos 1..N: cartão flutuante NÃO-BLOQUEANTE, completo e recolhível
  return (
    <div
      role="dialog"
      aria-label={tour.label}
      className="fixed right-3 bottom-20 left-3 z-[65] sm:right-auto sm:w-[440px] sm:max-w-[calc(100vw-2rem)] md:bottom-6 md:left-6"
    >
      <div className="card-axpet flex max-h-[75vh] flex-col border-2 border-[#FF7A00]/65 bg-white p-4 shadow-[0_20px_50px_-10px_rgba(61,15,87,0.38)] sm:p-5">
        {/* Cabeçalho fixo */}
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
                {tour.label} • {stepIdx + 1} de {tour.steps.length}
              </p>
              <h2 className="font-display text-base leading-tight font-extrabold text-[#5B1A7E]">
                {currentStep.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              aria-label={compact ? "Expandir detalhes" : "Recolher detalhes"}
              title={compact ? "Expandir detalhes" : "Recolher detalhes"}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
            >
              {compact ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => persistProgress({ dismissed: true })}
              aria-label="Encerrar tour"
              title="Encerrar tour"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Barra de progresso + atalho para lista de telas */}
        <div className="mt-2.5 flex items-center gap-2">
          <div className="flex flex-1 gap-1">
            {tour.steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  i <= stepIdx ? "bg-[#FF7A00]" : "bg-[#EFE6F7]"
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowIndex((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FBF8FD] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer"
          >
            <MapPin className="h-3 w-3 text-[#FF7A00]" />
            {showIndex ? "Fechar lista" : "Ir para tela"}
          </button>
        </div>

        {/* Seletor rápido de qualquer tela do tour */}
        {showIndex && (
          <div className="mt-2.5 max-h-40 space-y-1 overflow-y-auto rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-2">
            {tour.steps.map((s, i) => (
              <button
                key={s.href}
                type="button"
                disabled={pendingStepIdx !== null}
                onClick={() => goToStep(i)}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors cursor-pointer ${
                  i === stepIdx
                    ? "bg-[#5B1A7E] text-white"
                    : "text-[#3D0F57] hover:bg-[#EFE6F7]"
                }`}
              >
                <span className="truncate">{s.title}</span>
                <span className="ml-2 text-[10px] opacity-75">{s.href}</span>
              </button>
            ))}
          </div>
        )}

        {/* Conteúdo rico com rolagem interna quando expandido */}
        {!compact && (
          <div className="mt-3 space-y-2.5 overflow-y-auto pr-1 text-xs leading-relaxed text-[#2B2B33]">
            <div className="rounded-xl bg-[#FBF8FD] p-2.5">
              <p>
                <strong className="text-[#5B1A7E]">O que é:</strong>{" "}
                {currentStep.whatIs}
              </p>
              <p className="mt-1">
                <strong className="text-[#5B1A7E]">Para que serve:</strong>{" "}
                {currentStep.purpose}
              </p>
            </div>

            <div className="space-y-1">
              <p className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#5B1A7E] uppercase">
                <ListChecks className="h-3.5 w-3.5 text-[#FF7A00]" />
                Como usar / preencher
              </p>
              <ul className="list-disc space-y-1 pl-4 text-[#2B2B33]">
                {currentStep.howTo.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#FFB800]/50 bg-[#FFF9EB] p-2.5 text-[#4A2B00]">
              <p className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B85D00] uppercase">
                <Lightbulb className="h-3.5 w-3.5" />
                Exemplo prático
              </p>
              <p className="mt-0.5 text-xs">{currentStep.example}</p>
            </div>
          </div>
        )}

        {/* Rodapé fixo com Pausar / Voltar / Próximo */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#5B1A7E]/10 pt-3">
          <button
            type="button"
            onClick={handlePause}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#EFE6F7] px-3 text-[11px] font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
          >
            <Pause className="h-3 w-3" />
            Pausar para fazer agora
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
                onClick={() =>
                  persistProgress({
                    dismissed: false,
                    completed: true,
                    paused: false,
                  })
                }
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

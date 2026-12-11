"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface NavigatorWithPwa extends Navigator {
  standalone?: boolean;
  getInstalledRelatedApps?: () => Promise<
    Array<{ id?: string; platform?: string }>
  >;
}

interface WindowWithPwa extends Window {
  __AXPET_PWA_PROMPT__?: BeforeInstallPromptEvent | null;
}

function isMobileOrTabletDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent || "";
  const isUaMobileOrTablet =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|Mobile|CriOS|FxiOS|SamsungBrowser/i.test(
      ua
    );
  const isModernIpad =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const isCompactViewport = window.innerWidth <= 1024;

  return (
    isUaMobileOrTablet || isModernIpad || isCoarsePointer || isCompactViewport
  );
}

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as NavigatorWithPwa;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    Boolean(nav.standalone)
  );
}

export function PwaInstallBanner({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);
  const [eligible, setEligible] = useState(false);
  const [ios, setIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [dismissedThisVisit, setDismissedThisVisit] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Sincroniza login sem nunca derrubar o isLoggedIn=true vindo do servidor
  useEffect(() => {
    if (isLoggedIn) setLoggedIn(true);
    try {
      const supabase = createClient();
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          setLoggedIn(true);
        }
      });
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") {
          setLoggedIn(false);
        } else if (session?.user) {
          setLoggedIn(true);
        }
      });
      return () => subscription.unsubscribe();
    } catch {
      return undefined;
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!loggedIn) {
      setEligible(false);
      return;
    }

    let cancelled = false;
    const win = window as WindowWithPwa;

    async function evaluateEligibility() {
      if (cancelled) return;
      if (isRunningStandalone()) {
        setEligible(false);
        return;
      }
      if (!isMobileOrTabletDevice()) {
        setEligible(false);
        return;
      }

      setIos(isIosDevice());

      // Se o navegador disparou beforeinstallprompt, é garantia de que o app NÃO está instalado
      if (win.__AXPET_PWA_PROMPT__) {
        setDeferredPrompt(win.__AXPET_PWA_PROMPT__);
        setEligible(true);
        return;
      }

      const nav = navigator as NavigatorWithPwa;
      if (typeof nav.getInstalledRelatedApps === "function") {
        try {
          const apps = await nav.getInstalledRelatedApps();
          if (apps && apps.length > 0) {
            setEligible(false);
            return;
          }
        } catch {
          // Segue exibindo
        }
      }

      if (!cancelled) {
        setEligible(true);
      }
    }

    evaluateEligibility();

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      win.__AXPET_PWA_PROMPT__ = promptEvent;
      setDeferredPrompt(promptEvent);
      if (isMobileOrTabletDevice() && !isRunningStandalone()) {
        setEligible(true);
      }
    };

    const handlePromptReady = () => {
      if (win.__AXPET_PWA_PROMPT__) {
        setDeferredPrompt(win.__AXPET_PWA_PROMPT__);
        if (isMobileOrTabletDevice() && !isRunningStandalone()) {
          setEligible(true);
        }
      }
    };

    const handleInstalled = () => {
      win.__AXPET_PWA_PROMPT__ = null;
      setDeferredPrompt(null);
      setEligible(false);
    };

    const handleResize = () => {
      evaluateEligibility();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("axpet:pwa-prompt-ready", handlePromptReady);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true;
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("axpet:pwa-prompt-ready", handlePromptReady);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("resize", handleResize);
    };
  }, [loggedIn]);

  if (!loggedIn || !eligible || dismissedThisVisit) {
    return null;
  }

  async function handleInstallClick() {
    const win = window as WindowWithPwa;
    const promptToUse = deferredPrompt || win.__AXPET_PWA_PROMPT__ || null;

    if (promptToUse) {
      setInstalling(true);
      try {
        await promptToUse.prompt();
        const choice = await promptToUse.userChoice;
        if (choice.outcome === "accepted") {
          setEligible(false);
        }
        win.__AXPET_PWA_PROMPT__ = null;
        setDeferredPrompt(null);
      } finally {
        setInstalling(false);
      }
      return;
    }

    // iOS Safari ou navegador mobile sem prompt nativo: mostra passo a passo rápido
    setShowInstructions((prev) => !prev);
  }

  return (
    <section
      aria-label="Instalar aplicativo AXPET"
      className="card-axpet relative overflow-hidden border-2 border-[#FF7A00]/35 bg-gradient-to-r from-[#5B1A7E] via-[#4D146B] to-[#3D0F57] p-4 text-white shadow-[0_12px_28px_-6px_rgba(91,26,126,0.35)]"
    >
      <button
        type="button"
        onClick={() => setDismissedThisVisit(true)}
        aria-label="Fechar aviso de instalação"
        className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-3.5 pr-8">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-[#FFB800] bg-white p-1 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/icon-192.png"
            alt="Ícone do App AXPET"
            className="h-full w-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#FFB800] uppercase">
            <Smartphone className="h-3.5 w-3.5" />
            App AXPET
          </p>
          <h2 className="font-display text-base leading-tight font-extrabold sm:text-lg">
            Instale o atalho da AXPET na sua tela inicial
          </h2>
          <p className="mt-0.5 text-xs text-white/85">
            Acesse mais rápido seus pets, agendamentos, comunidade e Caramelo
            IA direto como aplicativo!
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={installing}
          onClick={handleInstallClick}
          className="bg-brand-orange-gradient inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-extrabold text-white shadow-md disabled:opacity-60 cursor-pointer"
        >
          {ios && !deferredPrompt ? (
            <>
              <Share className="h-4 w-4" />
              {showInstructions
                ? "Ocultar passo a passo"
                : "Instalar no iPhone / iPad"}
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              {installing ? "Instalando..." : "Baixar aplicativo"}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDismissedThisVisit(true)}
          className="inline-flex h-10 items-center rounded-full bg-white/10 px-4 text-xs font-bold text-white/90 hover:bg-white/20 cursor-pointer"
        >
          Agora não
        </button>
      </div>

      {showInstructions && (
        <div className="mt-3 rounded-2xl bg-white/10 p-3 text-xs leading-relaxed text-white">
          {ios ? (
            <ol className="list-decimal space-y-1 pl-4">
              <li>
                Toque no botão <strong>Compartilhar</strong> (ícone de quadrado
                com seta para cima) na barra do Safari.
              </li>
              <li>
                Role para baixo e toque em{" "}
                <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
              </li>
              <li>
                Toque em <strong>Adicionar</strong> no canto superior direito!
              </li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-1 pl-4">
              <li>
                Toque no menu do navegador (<strong>⋮</strong> no canto superior
                direito).
              </li>
              <li>
                Selecione <strong>&ldquo;Instalar aplicativo&rdquo;</strong> ou{" "}
                <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong>.
              </li>
            </ol>
          )}
        </div>
      )}
    </section>
  );
}

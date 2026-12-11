"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertCircle, Download, Share, Smartphone, X } from "lucide-react";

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

const DISMISS_KEY = "axpet_pwa_dismissed_until";
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

function isDismissedRecently(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return !Number.isNaN(until) && Date.now() < until;
  } catch {
    return false;
  }
}

function saveDismissFor3Days() {
  try {
    window.localStorage.setItem(
      DISMISS_KEY,
      String(Date.now() + THREE_DAYS_MS)
    );
  } catch {
    // Ignora em navegação privada/restrita
  }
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

function isIosNonSafariBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (!isIosDevice()) return false;
  // Chrome (CriOS), Firefox (FxiOS), Edge (EdgiOS), Opera (OPiOS), Instagram, Facebook, WhatsApp etc.
  if (
    /CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|WhatsApp|Line|GSA/i.test(ua)
  ) {
    return true;
  }
  return !/Safari/i.test(ua);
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

export function PwaInstallBanner() {
  const pathname = usePathname();
  const isAdminRoute = Boolean(pathname?.startsWith("/admin"));

  const [eligible, setEligible] = useState(false);
  const [ios, setIos] = useState(false);
  const [iosNonSafari, setIosNonSafari] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showModalGuide, setShowModalGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const win = window as WindowWithPwa;

    setIos(isIosDevice());
    setIosNonSafari(isIosNonSafariBrowser());

    if (isDismissedRecently()) {
      setDismissed(true);
    }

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
      setShowModalGuide(false);
    };

    const handleManualTrigger = async () => {
      if (isRunningStandalone()) return;
      setIos(isIosDevice());
      setIosNonSafari(isIosNonSafariBrowser());
      const promptToUse = win.__AXPET_PWA_PROMPT__ || null;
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
      } else {
        setShowModalGuide(true);
      }
    };

    const handleResize = () => {
      evaluateEligibility();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("axpet:pwa-prompt-ready", handlePromptReady);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("axpet:trigger-pwa-install", handleManualTrigger);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true;
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("axpet:pwa-prompt-ready", handlePromptReady);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener(
        "axpet:trigger-pwa-install",
        handleManualTrigger
      );
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  function handleDismiss() {
    saveDismissFor3Days();
    setDismissed(true);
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

    setShowModalGuide(true);
  }

  const showStrip = !isAdminRoute && eligible && !dismissed;

  return (
    <>
      {showStrip && (
        <aside
          aria-label="Instalar aplicativo AXPET"
          className="fixed right-3 bottom-[72px] left-3 z-40 mx-auto max-w-lg rounded-2xl border border-[#FFB800]/50 bg-[#3D0F57]/95 px-3.5 py-2.5 text-white shadow-[0_12px_30px_-6px_rgba(61,15,87,0.55)] backdrop-blur-md md:right-auto md:bottom-5 md:left-5 md:max-w-sm"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#FFB800] bg-white p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/icon-192.png"
                alt="AXPET"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-display truncate text-sm leading-tight font-extrabold">
                Baixar app AXPET
              </p>
              <p className="truncate text-[11px] text-white/80">
                Atalho rápido na sua tela inicial
              </p>
            </div>

            <button
              type="button"
              disabled={installing}
              onClick={handleInstallClick}
              className="bg-brand-orange-gradient inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {ios && !deferredPrompt ? (
                <>
                  <Share className="h-3.5 w-3.5" />
                  Como instalar
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  {installing ? "..." : "Instalar"}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Agora não"
              title="Agora não"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      )}

      {/* Modal de passo a passo (iPhone/iPad Safari, Chrome/Instagram no iOS ou outros navegadores) */}
      {showModalGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Como instalar o app AXPET"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 sm:items-center"
          onClick={() => setShowModalGuide(false)}
        >
          <div
            className="card-axpet w-full max-w-md space-y-4 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-[#FF7A00] bg-white p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/icon-192.png"
                    alt="App AXPET"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF7A00] uppercase">
                    <Smartphone className="h-3.5 w-3.5" />
                    Instalar Aplicativo
                  </p>
                  <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
                    Baixar app AXPET
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModalGuide(false)}
                aria-label="Fechar"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE6F7] text-[#5B1A7E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {ios ? (
              <div className="space-y-3 text-sm text-[#2B2B33]">
                {iosNonSafari && (
                  <div className="flex items-start gap-2 rounded-2xl border border-[#FF7A00]/35 bg-[#FFF7EE] p-3 text-xs font-bold text-[#9A4A00]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7A00]" />
                    <span>
                      No iPhone e iPad, a instalação do aplicativo funciona
                      apenas pelo navegador <strong>Safari</strong>. Abra{" "}
                      <strong>axpet.com.br</strong> no Safari e siga os passos
                      abaixo:
                    </span>
                  </div>
                )}

                <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed">
                  <li>
                    No <strong>Safari</strong>, toque no botão{" "}
                    <strong>Compartilhar</strong> (ícone de quadrado com seta
                    para cima na barra inferior).
                  </li>
                  <li>
                    Role as opções e toque em{" "}
                    <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                  </li>
                  <li>
                    Toque em <strong>Adicionar</strong> no canto superior
                    direito — pronto, o ícone da AXPET já vai aparecer na sua
                    tela!
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-2 text-xs leading-relaxed text-[#2B2B33]">
                <p className="font-semibold text-[#6E6A78]">
                  Para adicionar o aplicativo da AXPET à sua tela inicial:
                </p>
                <ol className="list-decimal space-y-2 pl-5">
                  <li>
                    Toque no menu do navegador (<strong>⋮</strong> no canto
                    superior direito).
                  </li>
                  <li>
                    Selecione{" "}
                    <strong>&ldquo;Instalar aplicativo&rdquo;</strong> ou{" "}
                    <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong>.
                  </li>
                  <li>
                    Confirme em <strong>Instalar</strong> para criar o atalho na
                    tela inicial!
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowModalGuide(false)}
              className="bg-brand-orange-gradient inline-flex h-10 w-full items-center justify-center rounded-full text-xs font-extrabold text-white cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}

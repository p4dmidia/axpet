"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

const COOKIE_NAME = "axpet_lgpd_ok";

function hasConsentCookie(): boolean {
  if (typeof document === "undefined") return true;
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${COOKIE_NAME}=1`));
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!hasConsentCookie()) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  function handleAccept() {
    document.cookie = `${COOKIE_NAME}=1; path=/; max-age=31536000; SameSite=Lax`;
    setVisible(false);
  }

  return (
    <div
      role="region"
      aria-label="Aviso de Privacidade e LGPD"
      className="fixed right-4 bottom-20 left-4 z-40 mx-auto max-w-3xl rounded-2xl border border-[#5B1A7E]/20 bg-white/95 p-4 shadow-[0_14px_36px_-8px_rgba(61,15,87,0.3)] backdrop-blur-md md:right-24 md:bottom-5 md:left-6"
    >
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#2B2B33]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#5B1A7E]" />
          <p>
            Usamos cookies essenciais para seu login e carrinho funcionarem com
            segurança, conforme a{" "}
            <Link
              href="/lgpd"
              className="font-bold text-[#5B1A7E] underline hover:text-[#FF7A00]"
            >
              LGPD
            </Link>
            , os{" "}
            <Link
              href="/termos"
              className="font-bold text-[#5B1A7E] underline hover:text-[#FF7A00]"
            >
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link
              href="/privacidade"
              className="font-bold text-[#5B1A7E] underline hover:text-[#FF7A00]"
            >
              Política de Privacidade
            </Link>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={handleAccept}
          className="bg-brand-orange-gradient inline-flex h-9 shrink-0 items-center justify-center rounded-full px-5 text-xs font-bold text-white shadow-sm cursor-pointer"
        >
          Entendi e concordo
        </button>
      </div>
    </div>
  );
}

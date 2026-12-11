"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as NavigatorWithStandalone;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    Boolean(nav.standalone)
  );
}

export function PwaHeaderInstallButton({
  variant = "pill",
  onAfterClick,
}: {
  variant?: "pill" | "menu";
  onAfterClick?: () => void;
}) {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    setHidden(isStandalone());

    const handleInstalled = () => setHidden(true);
    window.addEventListener("appinstalled", handleInstalled);
    return () => window.removeEventListener("appinstalled", handleInstalled);
  }, []);

  if (hidden) return null;

  function handleClick() {
    window.dispatchEvent(new Event("axpet:trigger-pwa-install"));
    onAfterClick?.();
  }

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-bold text-[#5B1A7E] hover:bg-[#EFE6F7] cursor-pointer"
      >
        <Download className="h-4 w-4 text-[#FF7A00]" />
        Baixar app AXPET
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Baixar app AXPET"
      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#5B1A7E]/20 bg-[#EFE6F7] px-3 text-[11px] font-extrabold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white md:hidden cursor-pointer"
    >
      <Download className="h-3.5 w-3.5 text-[#FF7A00]" />
      <span>Baixar app</span>
    </button>
  );
}

"use client";

import { Sparkles } from "lucide-react";

export function OpenCarameloButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("axpet:open-caramelo"))}
      className="bg-brand-orange-gradient mt-4 inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(255,122,0,0.5)] transition-transform hover:-translate-y-0.5 cursor-pointer"
    >
      <Sparkles className="h-4 w-4" />
      Conversar com o Caramelo IA
    </button>
  );
}

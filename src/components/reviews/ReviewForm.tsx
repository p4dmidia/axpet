"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ReviewForm({
  kind,
  targetId,
  providerName,
  providerSlug,
  itemLabel,
}: {
  kind: "servico" | "pedido";
  targetId: string;
  providerName: string;
  providerSlug: string;
  itemLabel: string;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, targetId, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível enviar sua avaliação.");
        setSaving(false);
        return;
      }

      setDone(true);
      router.refresh();
    } catch {
      setError("Erro de conexão ao enviar avaliação.");
      setSaving(false);
    }
  }

  if (done) {
    return (
      <div className="card-axpet mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22A861]/15 text-[#22A861]">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <h2 className="font-display mt-4 text-3xl font-extrabold text-[#5B1A7E]">
          Avaliação enviada!
        </h2>
        <p className="mt-2 text-sm text-[#6E6A78]">
          Obrigado por avaliar <strong>{providerName}</strong>! Sua opinião
          ajuda toda a comunidade AXPET.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/profissional/${providerSlug}`}
            className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
          >
            Ver página de {providerName}
          </Link>
          <Link
            href={kind === "servico" ? "/agenda" : "/pedidos"}
            className="inline-flex h-11 items-center rounded-full bg-[#EFE6F7] px-6 text-sm font-bold text-[#5B1A7E]"
          >
            Voltar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card-axpet mx-auto max-w-lg space-y-5 p-6 sm:p-8"
    >
      <div>
        <span className="rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E]">
          {kind === "servico" ? "Avaliar atendimento" : "Avaliar compra"}
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-[#5B1A7E]">
          Como foi com {providerName}?
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">{itemLabel}</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Estrelas */}
      <div className="space-y-2 text-center">
        <p className="text-xs font-bold text-[#3D0F57]">Sua nota (1 a 5):</p>
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= (hoverRating || rating);
            return (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                aria-label={`${star} estrela(s)`}
                className="transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  className={`h-10 w-10 ${
                    filled
                      ? "fill-[#FFB800] text-[#FFB800]"
                      : "text-[#5B1A7E]/25"
                  }`}
                />
              </button>
            );
          })}
        </div>
        <p className="font-display text-lg font-extrabold text-[#FF7A00]">
          {rating} de 5 estrelas
        </p>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
          Conte como foi sua experiência (opcional)
        </label>
        <textarea
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="O que você e seu pet mais gostaram?"
          className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
        />
      </div>

      <Button type="submit" size="lg" className="w-full" loading={saving}>
        Enviar avaliação
      </Button>
    </form>
  );
}

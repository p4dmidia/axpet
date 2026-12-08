"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageSquareReply, Star } from "lucide-react";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { Button } from "@/components/ui/Button";

export interface PublicReviewItem {
  id: string;
  author_name: string;
  rating: number;
  comment: string | null;
  provider_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export function ProviderReviewsSection({
  reviews: initialReviews,
  isProviderOwner,
}: {
  reviews: PublicReviewItem[];
  isProviderOwner: boolean;
}) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSendReply(reviewId: string) {
    if (replyText.trim().length < 2) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/reviews/${reviewId}/reply`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: replyText.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setReviews((prev) =>
          prev.map((r) =>
            r.id === reviewId
              ? {
                  ...r,
                  provider_reply: data.provider_reply,
                  replied_at: data.replied_at,
                }
              : r
          )
        );
        setReplyingId(null);
        setReplyText("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 pt-2">
      <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
        Avaliações de clientes ({reviews.length})
      </h2>

      {reviews.length === 0 ? (
        <div className="card-axpet p-6 text-sm text-[#6E6A78]">
          Ainda não há avaliações registradas. Apenas tutores que concluíram um
          serviço ou pedido podem avaliar.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id} className="card-axpet space-y-2.5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-extrabold text-[#5B1A7E]">
                    {rev.author_name}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= rev.rating
                            ? "fill-[#FFB800] text-[#FFB800]"
                            : "text-[#5B1A7E]/20"
                        }`}
                      />
                    ))}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#6E6A78]">
                  {formatDateTimeBR(rev.created_at)}
                </span>
              </div>

              {rev.comment && (
                <p className="text-sm text-[#2B2B33]">{rev.comment}</p>
              )}

              {rev.provider_reply ? (
                <div className="rounded-2xl bg-[#EFE6F7]/65 p-3.5 text-xs">
                  <p className="font-bold text-[#5B1A7E]">
                    Resposta do profissional:
                  </p>
                  <p className="mt-1 text-[#2B2B33]">{rev.provider_reply}</p>
                </div>
              ) : (
                isProviderOwner && (
                  <div>
                    {replyingId === rev.id ? (
                      <div className="space-y-2 pt-1">
                        <textarea
                          rows={2}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Escreva sua resposta ao cliente..."
                          className="w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3 text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setReplyingId(null)}
                          >
                            Cancelar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            loading={saving}
                            onClick={() => handleSendReply(rev.id)}
                          >
                            Enviar resposta
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingId(rev.id);
                          setReplyText("");
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#FF7A00] hover:underline cursor-pointer"
                      >
                        <MessageSquareReply className="h-3.5 w-3.5" />
                        Responder avaliação
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

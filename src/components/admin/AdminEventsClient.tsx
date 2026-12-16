"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, CheckCircle2, MapPin, Video, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export interface AdminEventItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  starts_at: string;
  venue_name: string;
  city: string;
  state: string;
  is_online: boolean;
  approval_status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  promoter_name: string;
  promoter_user_id: string;
  promoter_pix_key: string;
  lots_count: number;
  tickets_sold: number;
}

export function AdminEventsClient({
  initialEvents,
}: {
  initialEvents: AdminEventItem[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">(
    "all"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const filtered = initialEvents.filter((e) =>
    filter === "all" ? true : e.approval_status === filter
  );

  async function decide(
    ev: AdminEventItem,
    status: "approved" | "rejected",
    rejectReason?: string
  ) {
    setBusyId(ev.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("events")
        .update({
          approval_status: status,
          rejection_reason: status === "rejected" ? rejectReason ?? "" : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", ev.id);

      if (error) {
        setFeedback({ type: "err", text: "Erro ao atualizar: " + error.message });
        return;
      }

      if (ev.promoter_user_id) {
        await supabase.from("notifications").insert({
          user_id: ev.promoter_user_id,
          title:
            status === "approved"
              ? `Evento aprovado: ${ev.title}!`
              : `Evento não aprovado: ${ev.title}`,
          body:
            status === "approved"
              ? "Seu evento já está publicado na vitrine da Comunidade Pet e pronto para vender ingressos!"
              : `Motivo informado pelo Admin: ${rejectReason || "Não aprovado"}.`,
          link_url:
            status === "approved"
              ? `/comunidade/eventos/${ev.slug}`
              : "/comunidade/eventos/promotor",
        });
      }

      setRejectingId(null);
      setReason("");
      setFeedback({
        type: "ok",
        text: `Evento "${ev.title}" ${
          status === "approved" ? "aprovado e publicado" : "recusado"
        } com sucesso!`,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
              filter === f
                ? "bg-[#5B1A7E] text-white"
                : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
            }`}
          >
            {f === "all"
              ? `Todos (${initialEvents.length})`
              : f === "pending"
              ? "Pendentes"
              : f === "approved"
              ? "Aprovados"
              : "Recusados"}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border p-3.5 text-sm font-semibold ${
            feedback.type === "ok"
              ? "border-[#22A861]/30 bg-[#22A861]/10 text-[#197A46]"
              : "border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
          Nenhum evento encontrado neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ev) => (
            <div key={ev.id} className="card-axpet space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[#3D0F57]">
                      {ev.title}
                    </h3>
                    <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-bold text-[#5B1A7E]">
                      {ev.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        ev.approval_status === "approved"
                          ? "bg-[#22A861]/15 text-[#197A46]"
                          : ev.approval_status === "rejected"
                          ? "bg-[#E5484D]/15 text-[#E5484D]"
                          : "bg-[#FFB800]/20 text-[#9A6B00]"
                      }`}
                    >
                      {ev.approval_status === "approved"
                        ? "Aprovado"
                        : ev.approval_status === "rejected"
                        ? "Recusado"
                        : "Pendente"}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E6A78]">
                    Promotor: <strong>{ev.promoter_name}</strong> • PIX:{" "}
                    <strong>{ev.promoter_pix_key || "—"}</strong> •{" "}
                    {ev.lots_count} lote(s) • {ev.tickets_sold} ingresso(s)
                  </p>
                  <p className="flex flex-wrap items-center gap-3 text-xs text-[#3D0F57]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#FF7A00]" />
                      {new Date(ev.starts_at).toLocaleString("pt-BR")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {ev.is_online ? (
                        <>
                          <Video className="h-3.5 w-3.5 text-[#5B1A7E]" />
                          Online
                        </>
                      ) : (
                        <>
                          <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                          {[ev.venue_name, ev.city, ev.state]
                            .filter(Boolean)
                            .join(" • ")}
                        </>
                      )}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ev.approval_status === "approved" && (
                    <Link
                      href={`/comunidade/eventos/${ev.slug}`}
                      className="inline-flex h-9 items-center rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs font-bold text-[#5B1A7E]"
                    >
                      Ver página
                    </Link>
                  )}
                  {ev.approval_status !== "approved" && (
                    <Button
                      type="button"
                      size="sm"
                      loading={busyId === ev.id}
                      onClick={() => decide(ev, "approved")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Aprovar evento
                    </Button>
                  )}
                  {ev.approval_status !== "rejected" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRejectingId(ev.id);
                        setReason(ev.rejection_reason ?? "");
                      }}
                    >
                      <XCircle className="h-4 w-4 text-[#E5484D]" />
                      Recusar
                    </Button>
                  )}
                </div>
              </div>

              {rejectingId === ev.id && (
                <div className="space-y-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/5 p-3">
                  <label className="block text-xs font-bold text-[#B42329]">
                    Motivo da recusa (enviado ao promotor):
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Ex.: Falta endereço completo ou descrição do evento"
                    className="h-9 w-full rounded-xl border border-[#E5484D]/30 bg-white px-3 text-xs"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      loading={busyId === ev.id}
                      onClick={() => decide(ev, "rejected", reason)}
                    >
                      Confirmar recusa
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setRejectingId(null)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

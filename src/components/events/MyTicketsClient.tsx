"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Calendar, CheckCircle2, MapPin, Ticket, Video } from "lucide-react";
import { formatCurrencyBRL } from "@/lib/utils";

export interface MyTicketItem {
  id: string;
  qr_code_token: string;
  attendee_name: string;
  buyer_total: number;
  status: "pending_payment" | "valid" | "checked_in" | "cancelled";
  checked_in_at: string | null;
  payment_id: string | null;
  lot_name: string;
  event_title: string;
  event_slug: string;
  event_starts_at: string;
  event_venue: string;
  event_is_online: boolean;
  event_online_url: string | null;
}

const STATUS_META: Record<
  MyTicketItem["status"],
  { label: string; className: string }
> = {
  pending_payment: {
    label: "Aguardando pagamento",
    className: "bg-[#FFB800]/20 text-[#9A6B00]",
  },
  valid: {
    label: "Válido • Pronto para check-in",
    className: "bg-[#22A861]/15 text-[#197A46]",
  },
  checked_in: {
    label: "Check-in realizado",
    className: "bg-[#5B1A7E]/12 text-[#5B1A7E]",
  },
  cancelled: {
    label: "Cancelado",
    className: "bg-[#E5484D]/15 text-[#E5484D]",
  },
};

function TicketQrImage({ token }: { token: string }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(token, {
      width: 220,
      margin: 2,
      color: { dark: "#3D0F57", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token]);

  if (!dataUrl) {
    return (
      <div className="flex h-40 w-40 items-center justify-center rounded-2xl bg-[#FBF8FD] text-xs text-[#6E6A78]">
        Gerando QR...
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt={`QR Code do ingresso ${token}`}
      className="h-40 w-40 rounded-2xl border border-[#5B1A7E]/15 bg-white p-1.5"
    />
  );
}

export function MyTicketsClient({ tickets }: { tickets: MyTicketItem[] }) {
  if (tickets.length === 0) {
    return (
      <div className="card-axpet p-10 text-center space-y-3">
        <Ticket className="mx-auto h-10 w-10 text-[#FF7A00]" />
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Você ainda não tem ingressos
        </h2>
        <p className="text-sm text-[#6E6A78]">
          Explore encontros, feiras de adoção e palestras pet na Comunidade
          AXPET.
        </p>
        <Link
          href="/comunidade/eventos"
          className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
        >
          Ver Eventos Pet
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {tickets.map((t) => {
        const meta = STATUS_META[t.status];
        return (
          <div
            key={t.id}
            className="card-axpet flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-2">
              <span
                className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold ${meta.className}`}
              >
                {meta.label}
              </span>
              <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
                <Link
                  href={`/comunidade/eventos/${t.event_slug}`}
                  className="hover:text-[#FF7A00]"
                >
                  {t.event_title}
                </Link>
              </h2>
              <p className="text-xs font-bold text-[#3D0F57]">
                Lote: {t.lot_name} • Participante: {t.attendee_name} • Valor:{" "}
                <span className="text-[#FF7A00]">
                  {t.buyer_total === 0
                    ? "Gratuito"
                    : formatCurrencyBRL(t.buyer_total)}
                </span>
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#6E6A78]">
                <Calendar className="h-3.5 w-3.5 text-[#FF7A00]" />
                {new Date(t.event_starts_at).toLocaleString("pt-BR", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#6E6A78]">
                {t.event_is_online ? (
                  <>
                    <Video className="h-3.5 w-3.5 text-[#5B1A7E]" />
                    Evento Online
                    {t.status === "valid" && t.event_online_url && (
                      <a
                        href={t.event_online_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-1 font-bold text-[#5B1A7E] underline"
                      >
                        Acessar sala
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                    {t.event_venue}
                  </>
                )}
              </p>
              {t.status === "checked_in" && t.checked_in_at && (
                <p className="flex items-center gap-1 text-xs font-bold text-[#5B1A7E]">
                  <CheckCircle2 className="h-4 w-4 text-[#22A861]" />
                  Check-in validado em{" "}
                  {new Date(t.checked_in_at).toLocaleString("pt-BR")}
                </p>
              )}
              {t.status === "pending_payment" && t.payment_id && (
                <Link
                  href={`/pagamento/${t.payment_id}`}
                  className="bg-brand-orange-gradient mt-2 inline-flex h-9 items-center rounded-full px-4 text-xs font-bold text-white"
                >
                  Concluir pagamento
                </Link>
              )}
            </div>

            {t.status === "valid" || t.status === "checked_in" ? (
              <div className="flex flex-col items-center gap-1.5">
                <TicketQrImage token={t.qr_code_token} />
                <span className="rounded-lg bg-[#EFE6F7] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#5B1A7E]">
                  {t.qr_code_token}
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

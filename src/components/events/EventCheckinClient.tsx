"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, QrCode } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface CheckinAttendeeRow {
  id: string;
  attendee_name: string;
  lot_name: string;
  qr_code_token: string;
  status: "pending_payment" | "valid" | "checked_in" | "cancelled";
  checked_in_at: string | null;
}

export function EventCheckinClient({
  eventId,
  initialTickets,
}: {
  eventId: string;
  initialTickets: CheckinAttendeeRow[];
}) {
  const router = useRouter();
  const [tickets, setTickets] = useState<CheckinAttendeeRow[]>(initialTickets);
  const [tokenInput, setTokenInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const validOrChecked = tickets.filter(
    (t) => t.status === "valid" || t.status === "checked_in"
  );
  const checkedCount = tickets.filter((t) => t.status === "checked_in").length;

  async function submitCode(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setChecking(true);
    setResult(null);

    try {
      const res = await fetch("/api/events/tickets/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, qrCodeToken: clean }),
      });
      const data = await res.json();

      if (!res.ok) {
        setResult({
          ok: false,
          message: data.error || "Não foi possível validar o ingresso.",
        });
        return;
      }

      setResult({
        ok: true,
        message: `CHECK-IN LIBERADO! ${data.ticket.attendee_name} (${data.ticket.lot_name})`,
      });
      setTokenInput("");
      setTickets((prev) =>
        prev.map((t) =>
          t.id === data.ticket.id
            ? {
                ...t,
                status: "checked_in",
                checked_in_at: data.ticket.checked_in_at,
              }
            : t
        )
      );
      router.refresh();
    } catch {
      setResult({ ok: false, message: "Erro de conexão ao validar check-in." });
    } finally {
      setChecking(false);
    }
  }

  function handleForm(e: FormEvent) {
    e.preventDefault();
    submitCode(tokenInput);
  }

  return (
    <div className="space-y-6">
      {/* Contador */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-axpet p-4">
          <p className="text-xs font-bold text-[#6E6A78]">Ingressos válidos</p>
          <p className="font-display mt-1 text-2xl font-extrabold text-[#5B1A7E]">
            {validOrChecked.length}
          </p>
        </div>
        <div className="card-axpet p-4">
          <p className="text-xs font-bold text-[#6E6A78]">Check-ins feitos</p>
          <p className="font-display mt-1 text-2xl font-extrabold text-[#197A46]">
            {checkedCount}
          </p>
        </div>
        <div className="card-axpet p-4">
          <p className="text-xs font-bold text-[#6E6A78]">Faltam entrar</p>
          <p className="font-display mt-1 text-2xl font-extrabold text-[#FF7A00]">
            {Math.max(0, validOrChecked.length - checkedCount)}
          </p>
        </div>
      </div>

      {/* Leitor / Validador anti-duplicidade */}
      <form onSubmit={handleForm} className="card-axpet space-y-4 p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
          <QrCode className="h-5 w-5 text-[#FF7A00]" />
          Validar Ingresso (Check-in anti-duplicidade)
        </h2>
        <p className="text-xs text-[#6E6A78]">
          Leia o QR Code com um leitor ou digite o código do ingresso (ex.:
          EVT-...). Cada ingresso só pode entrar uma única vez.
        </p>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
            placeholder="Digite ou escaneie o código EVT-..."
            className="h-11 min-w-[240px] flex-1 rounded-2xl border border-[#5B1A7E]/25 bg-[#FBF8FD] px-4 font-mono text-sm font-bold uppercase text-[#5B1A7E] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
          <Button type="submit" size="lg" loading={checking}>
            Validar entrada
          </Button>
        </div>

        {result && (
          <div
            role="alert"
            className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm font-extrabold ${
              result.ok
                ? "border-[#22A861]/40 bg-[#22A861]/15 text-[#197A46]"
                : "border-[#E5484D]/40 bg-[#E5484D]/15 text-[#B42329]"
            }`}
          >
            {result.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <span>{result.message}</span>
          </div>
        )}
      </form>

      {/* Lista de Participantes */}
      <section className="card-axpet space-y-3 p-6">
        <h2 className="font-display text-lg font-extrabold text-[#5B1A7E]">
          Lista de Participantes
        </h2>
        {validOrChecked.length === 0 ? (
          <p className="text-sm text-[#6E6A78]">
            Nenhum ingresso confirmado para este evento ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {validOrChecked.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5B1A7E]/12 bg-[#FBF8FD] p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-[#3D0F57]">
                    {t.attendee_name}
                  </p>
                  <p className="text-xs text-[#6E6A78]">
                    {t.lot_name} •{" "}
                    <span className="font-mono font-bold text-[#5B1A7E]">
                      {t.qr_code_token}
                    </span>
                  </p>
                </div>

                {t.status === "checked_in" ? (
                  <span className="rounded-full bg-[#22A861]/15 px-3 py-1 text-xs font-extrabold text-[#197A46]">
                    Entrou{" "}
                    {t.checked_in_at
                      ? new Date(t.checked_in_at).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </span>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    loading={checking}
                    onClick={() => submitCode(t.qr_code_token)}
                  >
                    Fazer check-in
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

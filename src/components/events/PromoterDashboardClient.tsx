"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";
import { EVENT_CATEGORIES } from "@/lib/event-fees";

export interface PromoterProfileRow {
  id: string;
  user_id: string;
  display_name: string;
  document_number: string;
  phone: string;
  pix_key: string;
  city: string;
  state: string;
  status: "active" | "suspended";
}

export interface PromoterEventSummary {
  id: string;
  slug: string;
  title: string;
  category: string;
  starts_at: string;
  city: string;
  state: string;
  is_online: boolean;
  approval_status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  tickets_sold: number;
  net_revenue: number;
}

interface DraftLot {
  name: string;
  price: string;
  quantity_total: string;
}

export function PromoterDashboardClient({
  userId,
  defaultName,
  initialPromoter,
  initialEvents,
}: {
  userId: string;
  defaultName: string;
  initialPromoter: PromoterProfileRow | null;
  initialEvents: PromoterEventSummary[];
}) {
  const router = useRouter();
  const [promoter, setPromoter] = useState<PromoterProfileRow | null>(
    initialPromoter
  );

  // Form Promotor
  const [displayName, setDisplayName] = useState(
    initialPromoter?.display_name ?? defaultName
  );
  const [documentNumber, setDocumentNumber] = useState(
    initialPromoter?.document_number ?? ""
  );
  const [phone, setPhone] = useState(initialPromoter?.phone ?? "");
  const [pixKey, setPixKey] = useState(initialPromoter?.pix_key ?? "");
  const [city, setCity] = useState(initialPromoter?.city ?? "");
  const [stateUf, setStateUf] = useState(initialPromoter?.state ?? "");

  // Form Novo Evento
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(EVENT_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [isOnline, setIsOnline] = useState(false);
  const [onlineUrl, setOnlineUrl] = useState("");
  const [venueName, setVenueName] = useState("");
  const [address, setAddress] = useState("");
  const [eventCity, setEventCity] = useState(initialPromoter?.city ?? "");
  const [eventState, setEventState] = useState(initialPromoter?.state ?? "");
  const [coverUrl, setCoverUrl] = useState("");
  const [lots, setLots] = useState<DraftLot[]>([
    { name: "1º Lote", price: "50", quantity_total: "100" },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSavePromoter(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanDoc = documentNumber.replace(/\D/g, "");
    if (cleanDoc.length !== 11 && cleanDoc.length !== 14) {
      setError("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      if (promoter) {
        const { data, error: err } = await supabase
          .from("event_promoters")
          .update({
            display_name: displayName.trim(),
            document_number: cleanDoc,
            phone: phone.trim(),
            pix_key: pixKey.trim(),
            city: city.trim(),
            state: stateUf.trim().toUpperCase(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", promoter.id)
          .select("*")
          .single();

        if (err || !data) {
          setError("Erro ao atualizar dados: " + (err?.message ?? ""));
          return;
        }
        setPromoter(data as PromoterProfileRow);
        setSuccess("Dados do promotor atualizados!");
      } else {
        const { data, error: err } = await supabase
          .from("event_promoters")
          .insert({
            user_id: userId,
            display_name: displayName.trim(),
            document_number: cleanDoc,
            phone: phone.trim(),
            pix_key: pixKey.trim(),
            city: city.trim(),
            state: stateUf.trim().toUpperCase(),
          })
          .select("*")
          .single();

        if (err || !data) {
          setError("Erro ao cadastrar promotor: " + (err?.message ?? ""));
          return;
        }
        setPromoter(data as PromoterProfileRow);
        setSuccess("Cadastro de promotor concluído! Agora você já pode criar seu evento.");
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateEvent(e: FormEvent) {
    e.preventDefault();
    if (!promoter) return;
    setError(null);
    setSuccess(null);

    if (!title.trim() || !startsAt) {
      setError("Informe o título e a data/hora de início do evento.");
      return;
    }
    if (lots.length === 0 || lots.some((l) => !l.name.trim() || Number(l.quantity_total) <= 0)) {
      setError("Adicione pelo menos 1 lote válido com quantidade maior que zero.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const baseSlug = title
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 48);
      const slug = `${baseSlug || "evento"}-${Date.now().toString(36).slice(-4)}`;

      const { data: createdEvent, error: evErr } = await supabase
        .from("events")
        .insert({
          promoter_id: promoter.id,
          slug,
          title: title.trim(),
          category,
          description: description.trim(),
          cover_url: coverUrl.trim() || null,
          starts_at: new Date(startsAt).toISOString(),
          is_online: isOnline,
          online_url: isOnline ? onlineUrl.trim() || null : null,
          venue_name: isOnline ? "" : venueName.trim(),
          address: isOnline ? "" : address.trim(),
          city: isOnline ? "" : eventCity.trim(),
          state: isOnline ? "" : eventState.trim().toUpperCase(),
          approval_status: "pending",
          is_published: true,
        })
        .select("id")
        .single();

      if (evErr || !createdEvent) {
        setError("Erro ao criar evento: " + (evErr?.message ?? ""));
        return;
      }

      const { error: lotErr } = await supabase.from("event_ticket_lots").insert(
        lots.map((l, idx) => ({
          event_id: createdEvent.id,
          name: l.name.trim(),
          price: Math.max(0, Number(l.price.replace(",", ".")) || 0),
          quantity_total: Math.max(1, Math.floor(Number(l.quantity_total) || 1)),
          sort_order: idx,
          is_active: true,
        }))
      );

      if (lotErr) {
        setError("Evento criado, mas houve erro nos lotes: " + lotErr.message);
        return;
      }

      setTitle("");
      setDescription("");
      setStartsAt("");
      setVenueName("");
      setAddress("");
      setCoverUrl("");
      setLots([{ name: "1º Lote", price: "50", quantity_total: "100" }]);
      setCreateOpen(false);
      setSuccess(
        "Evento enviado para aprovação do Admin! Assim que aprovado, aparecerá na vitrine da Comunidade Pet."
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#197A46]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Cadastro de Promotor */}
      <section className="card-axpet space-y-4 p-6">
        <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          {promoter ? "Dados do Promotor" : "Cadastre-se como Promotor de Eventos"}
        </h2>
        <form onSubmit={handleSavePromoter} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Nome do Organizador / Marca *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                CPF ou CNPJ *
              </label>
              <input
                type="text"
                required
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                WhatsApp / Telefone *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Chave PIX para repasses *
              </label>
              <input
                type="text"
                required
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Cidade
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Estado (UF)
              </label>
              <input
                type="text"
                maxLength={2}
                value={stateUf}
                onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm uppercase"
              />
            </div>
          </div>
          <Button type="submit" size="sm" loading={saving}>
            {promoter ? "Salvar dados do promotor" : "Ativar perfil de promotor"}
          </Button>
        </form>
      </section>

      {/* Criar Evento + Meus Eventos */}
      {promoter && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              Meus Eventos ({initialEvents.length})
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen((v) => !v)}
            >
              <Plus className="h-4 w-4" />
              {createOpen ? "Fechar formulário" : "Criar novo evento"}
            </Button>
          </div>

          {createOpen && (
            <form
              onSubmit={handleCreateEvent}
              className="card-axpet space-y-4 p-6"
            >
              <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                Novo Evento Pet (enviado para aprovação do Admin)
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                    Título do evento *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Cãominhada de Primavera AXPET"
                    className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                    Data e hora de início *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                    URL da imagem de capa (opcional)
                  </label>
                  <input
                    type="url"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#3D0F57] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOnline}
                  onChange={(e) => setIsOnline(e.target.checked)}
                  className="h-4 w-4 accent-[#FF7A00]"
                />
                Evento Online (transmissão pela internet)
              </label>

              {isOnline ? (
                <input
                  type="url"
                  value={onlineUrl}
                  onChange={(e) => setOnlineUrl(e.target.value)}
                  placeholder="Link da sala / transmissão (ex.: YouTube, Meet, Zoom)"
                  className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="Local (ex.: Parque Ibirapuera)"
                    className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={eventCity}
                    onChange={(e) => setEventCity(e.target.value)}
                    placeholder="Cidade"
                    className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                  <input
                    type="text"
                    maxLength={2}
                    value={eventState}
                    onChange={(e) => setEventState(e.target.value.toUpperCase())}
                    placeholder="UF"
                    className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm uppercase"
                  />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Endereço completo"
                    className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm sm:col-span-4"
                  />
                </div>
              )}

              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descrição completa do evento, programação e orientações para os pets..."
                className="w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3 text-sm"
              />

              {/* Lotes */}
              <div className="space-y-2 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#5B1A7E]">
                    Lotes de Ingressos (preço 0 = gratuito)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setLots((prev) => [
                        ...prev,
                        {
                          name: `${prev.length + 1}º Lote`,
                          price: "0",
                          quantity_total: "50",
                        },
                      ])
                    }
                    className="text-xs font-extrabold text-[#FF7A00] hover:underline cursor-pointer"
                  >
                    + Adicionar lote
                  </button>
                </div>

                {lots.map((l, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-4">
                    <input
                      type="text"
                      value={l.name}
                      onChange={(e) =>
                        setLots((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Nome do lote"
                      className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={l.price}
                      onChange={(e) =>
                        setLots((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, price: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Preço (R$)"
                      className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min="1"
                        value={l.quantity_total}
                        onChange={(e) =>
                          setLots((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, quantity_total: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Qtd."
                        className="h-9 w-full rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
                      />
                      {lots.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLots((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remover lote"
                          className="px-2 text-[#E5484D] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Button type="submit" size="lg" loading={saving}>
                Enviar evento para aprovação
              </Button>
            </form>
          )}

          {initialEvents.length === 0 ? (
            <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
              Você ainda não criou nenhum evento. Clique em &ldquo;Criar novo
              evento&rdquo; acima para começar.
            </div>
          ) : (
            <div className="space-y-3">
              {initialEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="card-axpet flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold text-[#3D0F57]">
                        {ev.title}
                      </h3>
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
                          : "Aguardando aprovação"}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6A78]">
                      <Calendar className="mr-1 inline h-3.5 w-3.5 text-[#FF7A00]" />
                      {new Date(ev.starts_at).toLocaleString("pt-BR")} •{" "}
                      <strong>{ev.tickets_sold}</strong> ingresso(s) vendido(s) •
                      Receita líquida:{" "}
                      <strong className="text-[#197A46]">
                        {formatCurrencyBRL(ev.net_revenue)}
                      </strong>
                    </p>
                    {ev.approval_status === "rejected" && ev.rejection_reason && (
                      <p className="text-xs font-semibold text-[#E5484D]">
                        Motivo da recusa: {ev.rejection_reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ev.approval_status === "approved" && (
                      <>
                        <Link
                          href={`/comunidade/eventos/${ev.slug}`}
                          className="inline-flex h-9 items-center rounded-full border border-[#5B1A7E]/20 bg-white px-4 text-xs font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
                        >
                          Ver página
                        </Link>
                        <Link
                          href={`/comunidade/eventos/checkin/${ev.id}`}
                          className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold text-white"
                        >
                          <QrCode className="h-4 w-4" />
                          Fazer Check-in
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

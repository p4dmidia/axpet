"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCnaeCode } from "@/lib/document-validation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export interface AdminProviderRow {
  id: string;
  user_id: string;
  type: "professional" | "company";
  business_name: string;
  slug: string;
  document_type: string;
  document_number: string;
  cnpj_card_path?: string | null;
  cnae_primary?: string | null;
  cnae_primary_desc?: string | null;
  cnae_verified?: boolean;
  cnpj_status?: string | null;
  description: string | null;
  phone: string | null;
  address_city: string | null;
  address_state: string | null;
  approval_status: "pending" | "approved" | "rejected" | "suspended";
  rejection_reason: string | null;
  created_at: string;
}

const STATUS_TABS = [
  { id: "pending", label: "Pendentes" },
  { id: "approved", label: "Aprovados" },
  { id: "rejected", label: "Recusados" },
  { id: "suspended", label: "Suspensos" },
  { id: "all", label: "Todos" },
];

export function ApprovalsManager({
  initialProviders,
}: {
  initialProviders: AdminProviderRow[];
}) {
  const router = useRouter();
  const [providers, setProviders] = useState(initialProviders);
  const [tab, setTab] = useState<string>(
    initialProviders.some((p) => p.approval_status === "pending")
      ? "pending"
      : "all"
  );
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered =
    tab === "all"
      ? providers
      : providers.filter((p) => p.approval_status === tab);

  async function updateStatus(
    prov: AdminProviderRow,
    newStatus: "approved" | "rejected" | "suspended",
    reason?: string
  ) {
    setBusyId(prov.id);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();
      const { error: updErr } = await supabase
        .from("providers")
        .update({
          approval_status: newStatus,
          rejection_reason:
            newStatus === "approved" ? null : reason?.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", prov.id);

      if (updErr) {
        setError("Erro ao atualizar status: " + updErr.message);
        return;
      }

      // Notifica o profissional/empresa
      const notifMap = {
        approved: {
          title: "Seu cadastro foi aprovado na AXPET!",
          body: `Parabéns! ${prov.business_name} já está visível para tutores na plataforma.`,
          link_url: "/painel",
        },
        rejected: {
          title: "Cadastro profissional recusado",
          body: reason?.trim()
            ? `Motivo informado: ${reason.trim()}`
            : "Entre em contato com o suporte para revisar seus dados.",
          link_url: "/perfil",
        },
        suspended: {
          title: "Página suspensa temporariamente",
          body: reason?.trim() || "Sua página foi suspensa pela moderação AXPET.",
          link_url: "/perfil",
        },
      };

      await supabase.from("notifications").insert({
        user_id: prov.user_id,
        ...notifMap[newStatus],
      });

      setProviders((prev) =>
        prev.map((item) =>
          item.id === prov.id
            ? {
                ...item,
                approval_status: newStatus,
                rejection_reason:
                  newStatus === "approved" ? null : reason?.trim() || null,
              }
            : item
        )
      );
      setRejectingId(null);
      setRejectReason("");
      setSuccess(
        `${prov.business_name} atualizado para "${
          newStatus === "approved"
            ? "Aprovado"
            : newStatus === "rejected"
            ? "Recusado"
            : "Suspenso"
        }".`
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => {
          const count =
            t.id === "all"
              ? providers.length
              : providers.filter((p) => p.approval_status === t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                tab === t.id
                  ? "bg-[#5B1A7E] text-white"
                  : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
              )}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#22A861]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
          Nenhum cadastro nesta aba.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((prov) => (
            <div key={prov.id} className="card-axpet space-y-3 p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-0.5 text-xs font-bold text-[#5B1A7E]">
                      {prov.type === "company" ? (
                        <Building2 className="h-3.5 w-3.5 text-[#FF7A00]" />
                      ) : (
                        <Briefcase className="h-3.5 w-3.5 text-[#FF7A00]" />
                      )}
                      {prov.type === "company" ? "Empresa" : "Profissional"}
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold",
                        prov.approval_status === "approved" &&
                          "bg-[#22A861]/15 text-[#22A861]",
                        prov.approval_status === "pending" &&
                          "bg-[#FFB800]/20 text-[#9A6B00]",
                        (prov.approval_status === "rejected" ||
                          prov.approval_status === "suspended") &&
                          "bg-[#E5484D]/15 text-[#E5484D]"
                      )}
                    >
                      {prov.approval_status === "pending" && (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {prov.approval_status === "approved"
                        ? "Aprovado"
                        : prov.approval_status === "pending"
                        ? "Pendente"
                        : prov.approval_status === "rejected"
                        ? "Recusado"
                        : "Suspenso"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-extrabold text-[#5B1A7E]">
                      {prov.business_name}
                    </h2>
                    <Link
                      href={`/profissional/${prov.slug}`}
                      className="text-xs font-bold text-[#FF7A00] hover:underline inline-flex items-center gap-1"
                    >
                      Ver página <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  <p className="text-xs font-semibold text-[#6E6A78]">
                    {prov.document_type.toUpperCase()}: {prov.document_number}
                    {prov.cnpj_status ? ` (${prov.cnpj_status})` : ""}
                    {prov.phone ? ` • Tel: ${prov.phone}` : ""}
                  </p>
                  {prov.document_type === "cnpj" && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {prov.cnae_primary && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                            prov.cnae_verified
                              ? "bg-[#22A861]/15 text-[#22A861]"
                              : "bg-[#FFB800]/20 text-[#9A6B00]"
                          )}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          CNAE {formatCnaeCode(prov.cnae_primary)}
                          {prov.cnae_primary_desc
                            ? ` — ${prov.cnae_primary_desc}`
                            : ""}
                        </span>
                      )}
                      {prov.cnpj_card_path && (
                        <a
                          href={`/api/providers/${prov.id}/cnpj-card`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#EFE6F7] px-3 py-0.5 text-[11px] font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Ver Cartão CNPJ
                        </a>
                      )}
                    </div>
                  )}
                  {(prov.address_city || prov.address_state) && (
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E6A78]">
                      <MapPin className="h-3.5 w-3.5 text-[#FF7A00]" />
                      {[prov.address_city, prov.address_state]
                        .filter(Boolean)
                        .join(" - ")}
                    </p>
                  )}
                  {prov.description && (
                    <p className="text-xs text-[#2B2B33]">{prov.description}</p>
                  )}
                  {prov.rejection_reason && (
                    <p className="text-xs font-bold text-[#E5484D]">
                      Motivo: {prov.rejection_reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {prov.approval_status !== "approved" && (
                    <Button
                      type="button"
                      size="sm"
                      loading={busyId === prov.id}
                      onClick={() => updateStatus(prov, "approved")}
                    >
                      <Check className="h-4 w-4" />
                      Aprovar
                    </Button>
                  )}
                  {prov.approval_status === "pending" && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setRejectingId(prov.id);
                        setRejectReason("");
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Recusar
                    </Button>
                  )}
                  {prov.approval_status === "approved" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      loading={busyId === prov.id}
                      onClick={() =>
                        updateStatus(prov, "suspended", "Suspenso pelo admin")
                      }
                      className="text-[#E5484D] hover:bg-[#E5484D]/10"
                    >
                      Suspender
                    </Button>
                  )}
                </div>
              </div>

              {rejectingId === prov.id && (
                <div className="space-y-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/5 p-4">
                  <label className="block text-xs font-bold text-[#E5484D]">
                    Motivo da recusa (enviado ao profissional):
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Ex.: Documento ilegível ou CNPJ inválido"
                    className="h-10 w-full rounded-xl border border-[#E5484D]/30 bg-white px-3 text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setRejectingId(null)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={busyId === prov.id}
                      onClick={() =>
                        updateStatus(prov, "rejected", rejectReason)
                      }
                    >
                      Confirmar recusa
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

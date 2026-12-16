"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  FileText,
  Layers,
  PauseCircle,
  Plus,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";
import {
  PARTNER_STATUS_META,
  PARTNER_TYPE_META,
  type PartnerMaterialRow,
  type PartnerPlanRow,
  type PartnerStatus,
  type PartnerType,
} from "@/lib/partners";

export interface AdminPartnerItem {
  id: string;
  user_id: string;
  partner_type: PartnerType;
  plan_id: string | null;
  status: PartnerStatus;
  referral_code: string;
  coupon_code: string;
  sponsor_partner_id: string | null;
  document_number: string;
  phone: string;
  pix_key: string;
  city: string;
  state: string;
  bio: string;
  rejection_reason: string | null;
  created_at: string;
  profile_name: string;
  profile_email: string;
  plan_name: string;
  sponsor_code: string | null;
}

export interface AdminCommissionItem {
  id: string;
  partner_id: string;
  partner_user_id: string;
  partner_name: string;
  partner_type: PartnerType;
  partner_pix_key: string;
  level: 0 | 1 | 2 | 3;
  percent: number;
  amount: number;
  status: "pending" | "available" | "paid" | "reversed";
  release_at: string;
  paid_at: string | null;
  payout_receipt_url: string | null;
  payout_notes: string | null;
  created_at: string;
  sale_gross_amount: number;
}

export function AdminPartnersClient({
  initialPartners,
  initialPlans,
  initialMaterials,
  initialCommissions,
}: {
  initialPartners: AdminPartnerItem[];
  initialPlans: PartnerPlanRow[];
  initialMaterials: PartnerMaterialRow[];
  initialCommissions: AdminCommissionItem[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"partners" | "commissions" | "plans" | "materials">("partners");
  const [commissions, setCommissions] =
    useState<AdminCommissionItem[]>(initialCommissions);
  const [payingCommId, setPayingCommId] = useState<string | null>(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [payoutNotes, setPayoutNotes] = useState("");

  // Filtros de parceiros
  const [statusFilter, setStatusFilter] = useState<"all" | PartnerStatus>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | PartnerType>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Planos
  const [plans, setPlans] = useState<PartnerPlanRow[]>(initialPlans);
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [newPlan, setNewPlan] = useState({
    partner_type: "afiliado" as PartnerType,
    name: "",
    description: "",
    join_fee: "0",
    monthly_fee: "0",
    benefits: "",
    sort_order: "10",
  });

  // Materiais
  const [materials, setMaterials] =
    useState<PartnerMaterialRow[]>(initialMaterials);
  const [newMat, setNewMat] = useState({
    partner_type: "all" as "all" | PartnerType,
    title: "",
    description: "",
    url: "",
  });

  // Mapa de licenciados ativos por cidade/UF (para destacar sobreposição)
  const activeLicenciadosByCity = new Map<string, string[]>();
  for (const p of initialPartners) {
    if (p.partner_type === "licenciado" && p.status === "active" && p.city) {
      const key = `${p.city.trim().toLowerCase()}|${p.state.trim().toUpperCase()}`;
      const list = activeLicenciadosByCity.get(key) ?? [];
      list.push(p.id);
      activeLicenciadosByCity.set(key, list);
    }
  }

  const filteredPartners = initialPartners.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (typeFilter !== "all" && p.partner_type !== typeFilter) return false;
    return true;
  });

  async function updatePartnerStatus(
    partner: AdminPartnerItem,
    nextStatus: PartnerStatus,
    reason?: string
  ) {
    setBusyId(partner.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("partners")
        .update({
          status: nextStatus,
          rejection_reason: nextStatus === "rejected" ? reason ?? "" : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", partner.id);

      if (error) {
        setFeedback({ type: "err", text: "Erro ao atualizar: " + error.message });
        return;
      }

      const notifTitle =
        nextStatus === "active"
          ? "Parabéns! Você foi aprovado no Exército AXPet!"
          : nextStatus === "rejected"
          ? "Inscrição no Exército AXPet não aprovada"
          : "Status de Parceiro AXPet atualizado";

      const notifBody =
        nextStatus === "active"
          ? `Seu cadastro como ${PARTNER_TYPE_META[partner.partner_type].label} está ativo! Acesse /parceiros para copiar seu link e cupom (${partner.coupon_code}).`
          : nextStatus === "rejected"
          ? `Motivo: ${reason || "Cadastro não aprovado"}. Você pode corrigir e reenviar em /parceiros.`
          : "Seu cadastro de parceiro foi marcado como inativo pela administração.";

      await supabase.from("notifications").insert({
        user_id: partner.user_id,
        title: notifTitle,
        body: notifBody,
        link_url: "/parceiros",
      });

      setRejectingId(null);
      setRejectReason("");
      setFeedback({
        type: "ok",
        text: `Parceiro ${partner.profile_name} atualizado para "${PARTNER_STATUS_META[nextStatus].label}".`,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSavePlan(plan: PartnerPlanRow) {
    setBusyId(plan.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("partner_plans")
        .update({
          name: plan.name.trim(),
          description: plan.description.trim(),
          join_fee: Number(plan.join_fee) || 0,
          monthly_fee: Number(plan.monthly_fee) || 0,
          benefits: plan.benefits,
          is_active: plan.is_active,
          sort_order: Number(plan.sort_order) || 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", plan.id);

      if (error) {
        setFeedback({ type: "err", text: "Erro ao salvar plano: " + error.message });
        return;
      }
      setFeedback({ type: "ok", text: `Plano "${plan.name}" salvo com sucesso!` });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreatePlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newPlan.name.trim()) return;
    setBusyId("new-plan");
    setFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("partner_plans")
        .insert({
          partner_type: newPlan.partner_type,
          name: newPlan.name.trim(),
          description: newPlan.description.trim(),
          join_fee: Number(newPlan.join_fee.replace(",", ".")) || 0,
          monthly_fee: Number(newPlan.monthly_fee.replace(",", ".")) || 0,
          benefits: newPlan.benefits,
          is_active: true,
          sort_order: Number(newPlan.sort_order) || 10,
        })
        .select("*")
        .single();

      if (error || !data) {
        setFeedback({
          type: "err",
          text: "Erro ao criar plano: " + (error?.message ?? ""),
        });
        return;
      }

      setPlans((prev) => [
        ...prev,
        {
          ...(data as PartnerPlanRow),
          join_fee: Number(data.join_fee || 0),
          monthly_fee: Number(data.monthly_fee || 0),
        },
      ]);
      setNewPlan({
        partner_type: "afiliado",
        name: "",
        description: "",
        join_fee: "0",
        monthly_fee: "0",
        benefits: "",
        sort_order: "10",
      });
      setNewPlanOpen(false);
      setFeedback({ type: "ok", text: "Novo plano criado com sucesso!" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateMaterial(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newMat.title.trim() || !newMat.url.trim()) return;
    setBusyId("new-mat");
    setFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("partner_materials")
        .insert({
          partner_type: newMat.partner_type,
          title: newMat.title.trim(),
          description: newMat.description.trim(),
          url: newMat.url.trim(),
          is_active: true,
        })
        .select("*")
        .single();

      if (error || !data) {
        setFeedback({
          type: "err",
          text: "Erro ao adicionar material: " + (error?.message ?? ""),
        });
        return;
      }

      setMaterials((prev) => [data as PartnerMaterialRow, ...prev]);
      setNewMat({ partner_type: "all", title: "", description: "", url: "" });
      setFeedback({ type: "ok", text: "Material adicionado com sucesso!" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkCommissionPaid(comm: AdminCommissionItem) {
    setBusyId(comm.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const paidAt = new Date().toISOString();
      const { error } = await supabase
        .from("partner_commissions")
        .update({
          status: "paid",
          paid_at: paidAt,
          payout_receipt_url: receiptUrl.trim() || null,
          payout_notes: payoutNotes.trim() || null,
        })
        .eq("id", comm.id);

      if (error) {
        setFeedback({ type: "err", text: "Erro ao dar baixa: " + error.message });
        return;
      }

      if (comm.partner_user_id) {
        await supabase.from("notifications").insert({
          user_id: comm.partner_user_id,
          title: "Comissão paga!",
          body: `Sua comissão de ${formatCurrencyBRL(comm.amount)} foi paga via PIX (${comm.partner_pix_key}).`,
          link_url: "/parceiro",
        });
      }

      setCommissions((prev) =>
        prev.map((item) =>
          item.id === comm.id
            ? {
                ...item,
                status: "paid",
                paid_at: paidAt,
                payout_receipt_url: receiptUrl.trim() || null,
                payout_notes: payoutNotes.trim() || null,
              }
            : item
        )
      );
      setPayingCommId(null);
      setReceiptUrl("");
      setPayoutNotes("");
      setFeedback({
        type: "ok",
        text: `Comissão de ${formatCurrencyBRL(comm.amount)} para ${comm.partner_name} marcada como paga!`,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteMaterial(id: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("partner_materials")
        .delete()
        .eq("id", id);
      if (error) {
        setFeedback({ type: "err", text: "Erro ao remover: " + error.message });
        return;
      }
      setMaterials((prev) => prev.filter((m) => m.id !== id));
      setFeedback({ type: "ok", text: "Material removido." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sub-abas */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("partners")}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-extrabold cursor-pointer ${
            tab === "partners"
              ? "bg-[#FF7A00] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
          }`}
        >
          <Award className="h-4 w-4" />
          Parceiros ({initialPartners.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("commissions")}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-extrabold cursor-pointer ${
            tab === "commissions"
              ? "bg-[#FF7A00] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
          }`}
        >
          <Wallet className="h-4 w-4" />
          Comissões a Pagar (
          {commissions.filter((c) => c.status === "pending" || c.status === "available").length}
          )
        </button>
        <button
          type="button"
          onClick={() => setTab("plans")}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-extrabold cursor-pointer ${
            tab === "plans"
              ? "bg-[#FF7A00] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
          }`}
        >
          <Layers className="h-4 w-4" />
          Planos ({plans.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("materials")}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-extrabold cursor-pointer ${
            tab === "materials"
              ? "bg-[#FF7A00] text-white"
              : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15 hover:bg-[#EFE6F7]"
          }`}
        >
          <FileText className="h-4 w-4" />
          Materiais ({materials.length})
        </button>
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

      {/* ABA 1: PARCEIROS */}
      {tab === "partners" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                "all",
                "pending_approval",
                "active",
                "pending_payment",
                "inactive",
                "rejected",
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#5B1A7E] text-white"
                    : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/15"
                }`}
              >
                {st === "all" ? "Todos os status" : PARTNER_STATUS_META[st].label}
              </button>
            ))}

            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | PartnerType)
              }
              className="ml-auto h-9 rounded-full border border-[#5B1A7E]/20 bg-white px-3 text-xs font-bold text-[#5B1A7E]"
            >
              <option value="all">Todos os perfis</option>
              <option value="embaixador">Embaixador</option>
              <option value="afiliado">Afiliado</option>
              <option value="licenciado">Licenciado</option>
            </select>
          </div>

          {filteredPartners.length === 0 ? (
            <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
              Nenhum parceiro encontrado com os filtros atuais.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPartners.map((p) => {
                const cityKey = `${p.city.trim().toLowerCase()}|${p.state
                  .trim()
                  .toUpperCase()}`;
                const othersInCity = (
                  activeLicenciadosByCity.get(cityKey) ?? []
                ).filter((id) => id !== p.id);
                const hasCityOverlap =
                  p.partner_type === "licenciado" &&
                  Boolean(p.city) &&
                  othersInCity.length > 0;

                return (
                  <div key={p.id} className="card-axpet space-y-3 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-extrabold text-[#3D0F57]">
                            {p.profile_name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                              PARTNER_TYPE_META[p.partner_type].badgeClass
                            }`}
                          >
                            {PARTNER_TYPE_META[p.partner_type].label}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                              PARTNER_STATUS_META[p.status].badgeClass
                            }`}
                          >
                            {PARTNER_STATUS_META[p.status].label}
                          </span>
                        </div>
                        <p className="text-xs text-[#6E6A78]">
                          {p.profile_email} • Plano: <strong>{p.plan_name}</strong>{" "}
                          • Código/Cupom:{" "}
                          <strong className="text-[#5B1A7E]">
                            {p.coupon_code}
                          </strong>
                          {p.sponsor_code && (
                            <>
                              {" "}
                              • Indicado por:{" "}
                              <strong className="text-[#FF7A00]">
                                {p.sponsor_code}
                              </strong>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {p.status !== "active" && (
                          <Button
                            type="button"
                            size="sm"
                            loading={busyId === p.id}
                            onClick={() => updatePartnerStatus(p, "active")}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Aprovar / Ativar
                          </Button>
                        )}
                        {p.status === "active" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            loading={busyId === p.id}
                            onClick={() => updatePartnerStatus(p, "inactive")}
                          >
                            <PauseCircle className="h-4 w-4" />
                            Inativar
                          </Button>
                        )}
                        {p.status !== "rejected" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejectingId(p.id);
                              setRejectReason(p.rejection_reason ?? "");
                            }}
                          >
                            <XCircle className="h-4 w-4 text-[#E5484D]" />
                            Recusar
                          </Button>
                        )}
                      </div>
                    </div>

                    {hasCityOverlap && (
                      <div className="flex items-center gap-2 rounded-xl border border-[#FFB800]/50 bg-[#FFF7E6] px-3 py-2 text-xs font-bold text-[#9A6B00]">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Atenção: já existe {othersInCity.length} Licenciado(s)
                        ativo(s) em {p.city}/{p.state}. Você decide se aprova
                        mesmo assim.
                      </div>
                    )}

                    <div className="grid gap-2 rounded-2xl bg-[#FBF8FD] p-3 text-xs text-[#3D0F57] sm:grid-cols-4">
                      <div>
                        <span className="text-[#6E6A78]">CPF/CNPJ:</span>{" "}
                        <strong>{p.document_number || "—"}</strong>
                      </div>
                      <div>
                        <span className="text-[#6E6A78]">WhatsApp:</span>{" "}
                        <strong>{p.phone || "—"}</strong>
                      </div>
                      <div>
                        <span className="text-[#6E6A78]">Chave PIX:</span>{" "}
                        <strong>{p.pix_key || "—"}</strong>
                      </div>
                      <div>
                        <span className="text-[#6E6A78]">Cidade/UF:</span>{" "}
                        <strong>
                          {p.city ? `${p.city}/${p.state}` : "—"}
                        </strong>
                      </div>
                    </div>

                    {p.bio && (
                      <p className="text-xs text-[#6E6A78]">
                        <strong>Apresentação:</strong> {p.bio}
                      </p>
                    )}

                    {rejectingId === p.id && (
                      <div className="space-y-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/5 p-3">
                        <label className="block text-xs font-bold text-[#B42329]">
                          Motivo da recusa (será enviado ao usuário):
                        </label>
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Ex.: Dados incompletos ou chave PIX inválida"
                          className="h-10 w-full rounded-xl border border-[#E5484D]/30 bg-white px-3 text-xs"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            loading={busyId === p.id}
                            onClick={() =>
                              updatePartnerStatus(p, "rejected", rejectReason)
                            }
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
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 2: COMISSÕES A PAGAR */}
      {tab === "commissions" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 text-xs text-[#3D0F57]">
            Acompanhe todas as comissões geradas pelo motor MMN (N0 venda direta
            + N1/N2/N3 rede). Faça o pagamento via PIX (ou transferência Asaas)
            e registre a baixa com comprovante opcional.
          </div>

          {commissions.length === 0 ? (
            <div className="card-axpet p-8 text-center text-sm text-[#6E6A78]">
              Nenhuma comissão registrada ainda.
            </div>
          ) : (
            <div className="space-y-3">
              {commissions.map((c) => {
                const isOpen =
                  c.status === "pending" || c.status === "available";
                return (
                  <div key={c.id} className="card-axpet space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#3D0F57]">
                          {c.partner_name}{" "}
                          <span className="text-xs font-bold text-[#5B1A7E]">
                            ({PARTNER_TYPE_META[c.partner_type].label} •{" "}
                            {c.level === 0 ? "Venda Direta" : `Rede N${c.level}`})
                          </span>
                        </p>
                        <p className="text-xs text-[#6E6A78]">
                          Venda: {formatCurrencyBRL(c.sale_gross_amount)} •{" "}
                          {c.percent.toFixed(2).replace(".", ",")}% →{" "}
                          <strong className="text-[#FF7A00]">
                            {formatCurrencyBRL(c.amount)}
                          </strong>{" "}
                          • PIX: <strong>{c.partner_pix_key || "—"}</strong> •
                          Liberação:{" "}
                          {new Date(c.release_at).toLocaleDateString("pt-BR")}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                            c.status === "paid"
                              ? "bg-[#22A861]/15 text-[#197A46]"
                              : c.status === "reversed"
                              ? "bg-[#E5484D]/15 text-[#E5484D]"
                              : "bg-[#FFB800]/20 text-[#9A6B00]"
                          }`}
                        >
                          {c.status === "paid"
                            ? "Paga"
                            : c.status === "reversed"
                            ? "Estornada"
                            : c.status === "available"
                            ? "Disponível"
                            : "A liberar"}
                        </span>

                        {isOpen && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setPayingCommId(c.id);
                              setReceiptUrl("");
                              setPayoutNotes("");
                            }}
                          >
                            Marcar como paga
                          </Button>
                        )}
                      </div>
                    </div>

                    {payingCommId === c.id && (
                      <div className="space-y-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/5 p-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="url"
                            value={receiptUrl}
                            onChange={(e) => setReceiptUrl(e.target.value)}
                            placeholder="Link do comprovante PIX (opcional)"
                            className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
                          />
                          <input
                            type="text"
                            value={payoutNotes}
                            onChange={(e) => setPayoutNotes(e.target.value)}
                            placeholder="Observação do pagamento (opcional)"
                            className="h-9 rounded-xl border border-[#5B1A7E]/20 bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            loading={busyId === c.id}
                            onClick={() => handleMarkCommissionPaid(c)}
                          >
                            Confirmar baixa de {formatCurrencyBRL(c.amount)}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setPayingCommId(null)}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 3: PLANOS */}
      {tab === "plans" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#6E6A78]">
              Configure valores de adesão, mensalidade e benefícios de cada
              perfil. Valor 0 = gratuito/isento.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => setNewPlanOpen((v) => !v)}
            >
              <Plus className="h-4 w-4" />
              Novo plano
            </Button>
          </div>

          {newPlanOpen && (
            <form
              onSubmit={handleCreatePlan}
              className="card-axpet space-y-3 p-5"
            >
              <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
                Criar novo plano de parceiro
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={newPlan.partner_type}
                  onChange={(e) =>
                    setNewPlan((s) => ({
                      ...s,
                      partner_type: e.target.value as PartnerType,
                    }))
                  }
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                >
                  <option value="embaixador">Embaixador</option>
                  <option value="afiliado">Afiliado</option>
                  <option value="licenciado">Licenciado</option>
                </select>
                <input
                  type="text"
                  required
                  value={newPlan.name}
                  onChange={(e) =>
                    setNewPlan((s) => ({ ...s, name: e.target.value }))
                  }
                  placeholder="Nome do plano"
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm sm:col-span-2"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newPlan.join_fee}
                  onChange={(e) =>
                    setNewPlan((s) => ({ ...s, join_fee: e.target.value }))
                  }
                  placeholder="Taxa de adesão (R$)"
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newPlan.monthly_fee}
                  onChange={(e) =>
                    setNewPlan((s) => ({ ...s, monthly_fee: e.target.value }))
                  }
                  placeholder="Mensalidade (R$)"
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
                <input
                  type="number"
                  value={newPlan.sort_order}
                  onChange={(e) =>
                    setNewPlan((s) => ({ ...s, sort_order: e.target.value }))
                  }
                  placeholder="Ordem"
                  className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                />
              </div>
              <input
                type="text"
                value={newPlan.description}
                onChange={(e) =>
                  setNewPlan((s) => ({ ...s, description: e.target.value }))
                }
                placeholder="Descrição curta"
                className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              />
              <textarea
                rows={3}
                value={newPlan.benefits}
                onChange={(e) =>
                  setNewPlan((s) => ({ ...s, benefits: e.target.value }))
                }
                placeholder="Benefícios (um por linha)"
                className="w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3 text-sm"
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" loading={busyId === "new-plan"}>
                  Salvar novo plano
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setNewPlanOpen(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {plans.map((plan) => (
              <div key={plan.id} className="card-axpet space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      PARTNER_TYPE_META[plan.partner_type].badgeClass
                    }`}
                  >
                    {PARTNER_TYPE_META[plan.partner_type].label}
                  </span>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#3D0F57] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plan.is_active}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((item) =>
                            item.id === plan.id
                              ? { ...item, is_active: e.target.checked }
                              : item
                          )
                        )
                      }
                      className="h-4 w-4 accent-[#FF7A00]"
                    />
                    Plano ativo na página /parceiros
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                      Nome
                    </label>
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((item) =>
                            item.id === plan.id
                              ? { ...item, name: e.target.value }
                              : item
                          )
                        )
                      }
                      className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                      Taxa de adesão (R$) — atual:{" "}
                      {formatCurrencyBRL(plan.join_fee)}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={plan.join_fee}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((item) =>
                            item.id === plan.id
                              ? { ...item, join_fee: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                      Mensalidade (R$) — atual:{" "}
                      {formatCurrencyBRL(plan.monthly_fee)}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={plan.monthly_fee}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((item) =>
                            item.id === plan.id
                              ? { ...item, monthly_fee: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                    Descrição
                  </label>
                  <input
                    type="text"
                    value={plan.description}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((item) =>
                          item.id === plan.id
                            ? { ...item, description: e.target.value }
                            : item
                        )
                      )
                    }
                    className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6A78]">
                    Benefícios (um por linha)
                  </label>
                  <textarea
                    rows={3}
                    value={plan.benefits}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((item) =>
                          item.id === plan.id
                            ? { ...item, benefits: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3 text-sm"
                  />
                </div>

                <Button
                  type="button"
                  size="sm"
                  loading={busyId === plan.id}
                  onClick={() => handleSavePlan(plan)}
                >
                  Salvar alterações do plano
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 3: MATERIAIS */}
      {tab === "materials" && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateMaterial}
            className="card-axpet space-y-3 p-5"
          >
            <h3 className="font-display text-lg font-extrabold text-[#5B1A7E]">
              Adicionar material de divulgação
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                value={newMat.partner_type}
                onChange={(e) =>
                  setNewMat((s) => ({
                    ...s,
                    partner_type: e.target.value as "all" | PartnerType,
                  }))
                }
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
              >
                <option value="all">Todos os parceiros</option>
                <option value="embaixador">Somente Embaixadores</option>
                <option value="afiliado">Somente Afiliados</option>
                <option value="licenciado">Somente Licenciados</option>
              </select>
              <input
                type="text"
                required
                value={newMat.title}
                onChange={(e) =>
                  setNewMat((s) => ({ ...s, title: e.target.value }))
                }
                placeholder="Título (ex.: Kit de artes Instagram)"
                className="h-10 rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm sm:col-span-2"
              />
            </div>
            <input
              type="url"
              required
              value={newMat.url}
              onChange={(e) => setNewMat((s) => ({ ...s, url: e.target.value }))}
              placeholder="Link do material (Google Drive, Canva, PDF...)"
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
            <input
              type="text"
              value={newMat.description}
              onChange={(e) =>
                setNewMat((s) => ({ ...s, description: e.target.value }))
              }
              placeholder="Descrição curta (opcional)"
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
            <Button type="submit" size="sm" loading={busyId === "new-mat"}>
              <Plus className="h-4 w-4" />
              Publicar material
            </Button>
          </form>

          {materials.length === 0 ? (
            <div className="card-axpet p-6 text-center text-sm text-[#6E6A78]">
              Nenhum material cadastrado ainda.
            </div>
          ) : (
            <div className="space-y-2.5">
              {materials.map((m) => (
                <div
                  key={m.id}
                  className="card-axpet flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#5B1A7E]">
                        {m.partner_type === "all"
                          ? "Todos"
                          : PARTNER_TYPE_META[m.partner_type].label}
                      </span>
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-bold text-[#3D0F57] hover:text-[#FF7A00]"
                      >
                        {m.title}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    {m.description && (
                      <p className="mt-0.5 text-xs text-[#6E6A78]">
                        {m.description}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    loading={busyId === m.id}
                    onClick={() => handleDeleteMaterial(m.id)}
                  >
                    <Trash2 className="h-4 w-4 text-[#E5484D]" />
                    Remover
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

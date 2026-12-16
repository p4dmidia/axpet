"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Megaphone,
  Network,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCurrencyBRL } from "@/lib/utils";
import {
  PARTNER_STATUS_META,
  PARTNER_TYPE_META,
  type PartnerMaterialRow,
  type PartnerPlanRow,
  type PartnerRow,
  type PartnerType,
} from "@/lib/partners";

interface PartnerCommissionPreview {
  licenciadoDirectPercent: number;
  sellerPercent: number;
  networkL1Percent: number;
  networkL2Percent: number;
  networkL3Percent: number;
  cookieDays: number;
  releaseDays: number;
}

export function PartnersLandingClient({
  isLoggedIn,
  plans,
  existingPartner,
  pendingPaymentId,
  materials,
  initialSponsorCode,
  commissionPreview,
  appBaseUrl,
}: {
  isLoggedIn: boolean;
  plans: PartnerPlanRow[];
  existingPartner: PartnerRow | null;
  pendingPaymentId: string | null;
  materials: PartnerMaterialRow[];
  initialSponsorCode: string;
  commissionPreview: PartnerCommissionPreview;
  appBaseUrl: string;
}) {
  const router = useRouter();
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    plans[0]?.id ?? ""
  );
  const [documentNumber, setDocumentNumber] = useState(
    existingPartner?.document_number ?? ""
  );
  const [phone, setPhone] = useState(existingPartner?.phone ?? "");
  const [pixKey, setPixKey] = useState(existingPartner?.pix_key ?? "");
  const [city, setCity] = useState(existingPartner?.city ?? "");
  const [stateUf, setStateUf] = useState(existingPartner?.state ?? "");
  const [bio, setBio] = useState(existingPartner?.bio ?? "");
  const [desiredCode, setDesiredCode] = useState("");
  const [sponsorCode, setSponsorCode] = useState(initialSponsorCode);
  const [paymentMethod, setPaymentMethod] = useState<
    "pix" | "credit_card" | "boleto"
  >("pix");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [reapplyOpen, setReapplyOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<"link" | "coupon" | null>(
    null
  );

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0];

  function copyValue(kind: "link" | "coupon", value: string) {
    navigator.clipboard.writeText(value);
    setCopiedField(kind);
    setTimeout(() => setCopiedField(null), 2200);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedPlan) {
      setError("Nenhum plano de parceiro está ativo no momento.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/partners/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan.id,
          documentNumber,
          phone,
          pixKey,
          city,
          state: stateUf.toUpperCase(),
          bio,
          desiredCode,
          sponsorCode,
          acceptedTerms,
          paymentMethod,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Não foi possível enviar sua inscrição.");
        return;
      }

      if (data.paymentId) {
        router.push(`/pagamento/${data.paymentId}`);
        return;
      }

      setSuccessMsg(
        "Inscrição recebida com sucesso! Nossa equipe vai analisar seu cadastro e avisar você nas notificações."
      );
      setReapplyOpen(false);
      router.refresh();
    } catch {
      setError("Erro de conexão ao enviar inscrição. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  const showForm =
    isLoggedIn &&
    (!existingPartner || (existingPartner.status === "rejected" && reapplyOpen));

  const partnerTypeCards: {
    type: PartnerType;
    icon: typeof Megaphone;
    commissionText: string;
  }[] = [
    {
      type: "embaixador",
      icon: Megaphone,
      commissionText: `${commissionPreview.sellerPercent}% por venda indicada`,
    },
    {
      type: "afiliado",
      icon: Users,
      commissionText: `${commissionPreview.sellerPercent}% por venda indicada`,
    },
    {
      type: "licenciado",
      icon: Crown,
      commissionText: `${commissionPreview.licenciadoDirectPercent}% venda direta + ${commissionPreview.networkL1Percent}% rede N1`,
    },
  ];

  const shareBase = appBaseUrl.replace(/\/$/, "");

  return (
    <div className="space-y-10">
      {/* Hero Exército AXPet */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5B1A7E] via-[#4A1468] to-[#3D0F57] p-6 text-white shadow-lg sm:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FF7A00] px-3.5 py-1 text-xs font-extrabold tracking-wide uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Programa de Parceiros • Exército AXPet
          </span>
          <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-5xl">
            Transforme seu amor por pets em renda recorrente com a AXPet
          </h1>
          <p className="text-sm text-white/85 sm:text-base">
            Escolha atuar como <strong>Embaixador</strong>,{" "}
            <strong>Afiliado</strong> ou <strong>Licenciado</strong>. Você
            recebe link rastreado (válido por {commissionPreview.cookieDays}{" "}
            dias), cupom exclusivo e comissões transparentes direto no seu PIX.
          </p>

          {initialSponsorCode && !existingPartner && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FFB800]/50 bg-[#FFB800]/15 px-4 py-1.5 text-xs font-bold text-[#FFD566]">
              <Network className="h-4 w-4" />
              Você chegou por indicação do código{" "}
              <span className="font-extrabold text-white">
                {initialSponsorCode}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Status do Parceiro já cadastrado */}
      {existingPartner && (
        <section className="card-axpet space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#FF7A00] uppercase">
                Seu status no Exército AXPet
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
                {PARTNER_TYPE_META[existingPartner.partner_type].label} AXPet
              </h2>
            </div>
            <span
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                PARTNER_STATUS_META[existingPartner.status].badgeClass
              }`}
            >
              {PARTNER_STATUS_META[existingPartner.status].label}
            </span>
          </div>

          {existingPartner.status === "pending_payment" && (
            <div className="rounded-2xl border border-[#FFB800]/40 bg-[#FFF7E6] p-4 text-sm text-[#7A5400]">
              <p className="font-bold">
                Falta concluir o pagamento da taxa de adesão!
              </p>
              <p className="mt-1">
                Assim que o pagamento for confirmado, sua inscrição vai
                automaticamente para aprovação do Admin.
              </p>
              {pendingPaymentId && (
                <Link
                  href={`/pagamento/${pendingPaymentId}`}
                  className="bg-brand-orange-gradient mt-3 inline-flex h-10 items-center rounded-full px-5 text-xs font-bold text-white"
                >
                  Concluir pagamento agora
                </Link>
              )}
            </div>
          )}

          {existingPartner.status === "pending_approval" && (
            <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4 text-sm text-[#3D0F57]">
              Recebemos sua inscrição e nossa equipe administrativa está
              analisando seus dados. Assim que for aprovada, você receberá uma
              notificação no sininho e seu link de indicação ficará ativo.
            </div>
          )}

          {existingPartner.status === "inactive" && (
            <div className="rounded-2xl border border-[#6E6A78]/25 bg-[#F7F6F9] p-4 text-sm text-[#4A4652]">
              Seu cadastro de parceiro está <strong>inativo</strong> no momento.
              Entre em contato pelo{" "}
              <Link href="/contato" className="font-bold text-[#5B1A7E] underline">
                Fale Conosco
              </Link>{" "}
              se quiser reativá-lo.
            </div>
          )}

          {existingPartner.status === "rejected" && (
            <div className="space-y-3 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-4 text-sm text-[#B42329]">
              <p className="font-bold">Sua inscrição anterior foi recusada.</p>
              {existingPartner.rejection_reason && (
                <p>Motivo informado: {existingPartner.rejection_reason}</p>
              )}
              {!reapplyOpen && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setReapplyOpen(true)}
                >
                  Corrigir dados e reenviar inscrição
                </Button>
              )}
            </div>
          )}

          {existingPartner.status === "active" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EFE6F7]/70 p-4">
                <p className="text-sm font-bold text-[#5B1A7E]">
                  Seu cadastro está ativo! Acompanhe suas vendas, extrato de
                  comissões e sua rede de até 3 níveis no Painel do Parceiro.
                </p>
                <Link
                  href="/parceiro"
                  className="bg-brand-orange-gradient inline-flex h-10 items-center rounded-full px-5 text-xs font-extrabold text-white"
                >
                  Abrir Painel do Parceiro
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
                  <p className="text-xs font-bold text-[#6E6A78]">
                    Seu link exclusivo de indicação
                  </p>
                  <p className="mt-1 break-all text-sm font-extrabold text-[#5B1A7E]">
                    {`${shareBase}/?ref=${existingPartner.referral_code}`}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() =>
                      copyValue(
                        "link",
                        `${shareBase}/?ref=${existingPartner.referral_code}`
                      )
                    }
                  >
                    {copiedField === "link" ? (
                      <>
                        <Check className="h-4 w-4 text-[#22A861]" />
                        Link copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar link
                      </>
                    )}
                  </Button>
                </div>

                <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
                  <p className="text-xs font-bold text-[#6E6A78]">
                    Seu cupom de indicação
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tracking-wider text-[#FF7A00]">
                    {existingPartner.coupon_code}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() =>
                      copyValue("coupon", existingPartner.coupon_code)
                    }
                  >
                    {copiedField === "coupon" ? (
                      <>
                        <Check className="h-4 w-4 text-[#22A861]" />
                        Cupom copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar cupom
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {materials.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="text-sm font-extrabold text-[#5B1A7E]">
                    Materiais oficiais de divulgação
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {materials.map((mat) => (
                      <a
                        key={mat.id}
                        href={mat.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start justify-between gap-3 rounded-2xl border border-[#5B1A7E]/15 bg-white p-3.5 transition-colors hover:bg-[#FBF8FD]"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#3D0F57]">
                            {mat.title}
                          </p>
                          {mat.description && (
                            <p className="mt-0.5 text-xs text-[#6E6A78]">
                              {mat.description}
                            </p>
                          )}
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-[#FF7A00]" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Comparativo dos 3 Perfis */}
      <section className="space-y-4">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E] sm:text-3xl">
            Escolha como quer fazer parte
          </h2>
          <p className="mt-1 text-sm text-[#6E6A78]">
            Percentuais definidos de forma transparente pela AXPet (liberação em{" "}
            {commissionPreview.releaseDays} dias após a venda).
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {partnerTypeCards.map((item) => {
            const Icon = item.icon;
            const meta = PARTNER_TYPE_META[item.type];
            return (
              <div
                key={item.type}
                className="card-axpet flex flex-col justify-between p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFE6F7] text-[#5B1A7E]">
                      <Icon className="h-6 w-6 text-[#FF7A00]" />
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-extrabold text-[#3D0F57]">
                    {meta.label} AXPet
                  </h3>
                  <p className="text-xs font-semibold text-[#5B1A7E]">
                    {meta.tagline}
                  </p>
                  <p className="text-sm text-[#6E6A78]">{meta.highlight}</p>
                </div>

                <div className="mt-5 rounded-2xl bg-[#FBF8FD] p-3 text-xs font-extrabold text-[#5B1A7E]">
                  <Award className="mr-1.5 inline h-4 w-4 text-[#FF7A00]" />
                  {item.commissionText}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Planos Ativos do Banco */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
          Planos disponíveis
        </h2>

        {plans.length === 0 ? (
          <div className="card-axpet p-6 text-center text-sm text-[#6E6A78]">
            Nenhum plano de parceiro está ativo no momento. Volte em breve!
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((plan) => {
              const selected = selectedPlan?.id === plan.id;
              const benefitLines = plan.benefits
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean);

              return (
                <div
                  key={plan.id}
                  className={`card-axpet flex flex-col justify-between p-6 transition-all ${
                    selected
                      ? "ring-2 ring-[#FF7A00] border-[#FF7A00]"
                      : "border-[#5B1A7E]/15"
                  }`}
                >
                  <div className="space-y-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        PARTNER_TYPE_META[plan.partner_type].badgeClass
                      }`}
                    >
                      {PARTNER_TYPE_META[plan.partner_type].label}
                    </span>
                    <h3 className="font-display text-xl font-extrabold text-[#3D0F57]">
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="text-xs text-[#6E6A78]">
                        {plan.description}
                      </p>
                    )}

                    <div className="rounded-2xl bg-[#FBF8FD] p-3.5 space-y-1">
                      <p className="text-xs text-[#6E6A78]">
                        Taxa de adesão:{" "}
                        <strong className="text-base text-[#5B1A7E]">
                          {plan.join_fee > 0
                            ? formatCurrencyBRL(plan.join_fee)
                            : "Gratuita"}
                        </strong>
                      </p>
                      <p className="text-xs text-[#6E6A78]">
                        Mensalidade:{" "}
                        <strong className="text-sm text-[#3D0F57]">
                          {plan.monthly_fee > 0
                            ? `${formatCurrencyBRL(plan.monthly_fee)}/mês`
                            : "Isenta"}
                        </strong>
                      </p>
                    </div>

                    {benefitLines.length > 0 && (
                      <ul className="space-y-1.5 pt-1 text-xs text-[#3D0F57]">
                        {benefitLines.map((b, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22A861]" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {showForm && (
                    <Button
                      type="button"
                      variant={selected ? "primary" : "outline"}
                      size="sm"
                      className="mt-5 w-full"
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        document
                          .getElementById("formulario-parceiro")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {selected ? "Plano selecionado" : "Escolher este plano"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* CTA para visitante não logado */}
      {!isLoggedIn && (
        <section className="card-axpet p-6 text-center sm:p-8">
          <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
            Pronto para entrar no Exército AXPet?
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#6E6A78]">
            Para se inscrever como Embaixador, Afiliado ou Licenciado, entre na
            sua conta ou crie uma conta gratuita agora mesmo.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/entrar?next=/parceiros"
              className="bg-brand-orange-gradient inline-flex h-11 items-center rounded-full px-6 text-sm font-bold text-white"
            >
              Entrar para me inscrever
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex h-11 items-center rounded-full border border-[#5B1A7E]/25 bg-white px-6 text-sm font-bold text-[#5B1A7E] hover:bg-[#EFE6F7]"
            >
              Criar minha conta
            </Link>
          </div>
        </section>
      )}

      {/* Formulário de Inscrição */}
      {showForm && plans.length > 0 && (
        <section id="formulario-parceiro" className="card-axpet p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-extrabold text-[#5B1A7E]">
              Formulário de Inscrição
            </h2>
            <p className="mt-1 text-sm text-[#6E6A78]">
              Plano selecionado:{" "}
              <strong className="text-[#FF7A00]">{selectedPlan?.name}</strong>{" "}
              (
              {selectedPlan && selectedPlan.join_fee > 0
                ? `Adesão ${formatCurrencyBRL(selectedPlan.join_fee)}`
                : "Adesão gratuita"}
              )
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#197A46]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Plano escolhido *
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({PARTNER_TYPE_META[p.partner_type].label})
                    </option>
                  ))}
                </select>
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
                  placeholder="Somente números ou formatado"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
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
                  placeholder="(11) 99999-9999"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Chave PIX (para receber comissões) *
                </label>
                <input
                  type="text"
                  required
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="CPF, CNPJ, e-mail, celular ou chave aleatória"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Cidade{" "}
                  {selectedPlan?.partner_type === "licenciado"
                    ? "*"
                    : "(opcional)"}
                </label>
                <input
                  type="text"
                  required={selectedPlan?.partner_type === "licenciado"}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex.: São Paulo"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Estado (UF){" "}
                  {selectedPlan?.partner_type === "licenciado"
                    ? "*"
                    : "(opcional)"}
                </label>
                <input
                  type="text"
                  maxLength={2}
                  required={selectedPlan?.partner_type === "licenciado"}
                  value={stateUf}
                  onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                  placeholder="SP"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm uppercase text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Código/Cupom desejado (opcional)
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={desiredCode}
                  onChange={(e) =>
                    setDesiredCode(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                    )
                  }
                  placeholder="Ex.: CAMILAPET (geramos automático se vazio)"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm uppercase text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                  Código de quem te indicou (opcional)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={sponsorCode}
                  onChange={(e) => setSponsorCode(e.target.value.toUpperCase())}
                  placeholder="Se veio por um parceiro, informe aqui"
                  className="h-11 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm uppercase text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
                Conte um pouco sobre como pretende divulgar a AXPet (opcional)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex.: Tenho perfil no Instagram sobre pets, conheço petshops da minha região..."
                className="w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
              />
            </div>

            {selectedPlan && selectedPlan.join_fee > 0 && (
              <div className="rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-4">
                <p className="mb-2 text-xs font-extrabold text-[#5B1A7E]">
                  Forma de pagamento da taxa de adesão (
                  {formatCurrencyBRL(selectedPlan.join_fee)})
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["pix", "credit_card", "boleto"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
                        paymentMethod === m
                          ? "bg-[#5B1A7E] text-white"
                          : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/20"
                      }`}
                    >
                      {m === "pix"
                        ? "PIX"
                        : m === "credit_card"
                        ? "Cartão de Crédito"
                        : "Boleto"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-start gap-2.5 text-xs text-[#3D0F57] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#FF7A00]"
              />
              <span>
                Li e aceito os{" "}
                <Link href="/termos" className="font-bold text-[#5B1A7E] underline">
                  Termos de Uso
                </Link>
                , a{" "}
                <Link
                  href="/privacidade"
                  className="font-bold text-[#5B1A7E] underline"
                >
                  Política de Privacidade
                </Link>{" "}
                e as regras do Programa de Parceiros AXPet (comissões válidas
                apenas enquanto o cadastro estiver ativo).
              </span>
            </label>

            <Button type="submit" size="lg" loading={submitting}>
              {selectedPlan && selectedPlan.join_fee > 0
                ? `Enviar inscrição e pagar ${formatCurrencyBRL(
                    selectedPlan.join_fee
                  )}`
                : "Enviar inscrição no Exército AXPet"}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}

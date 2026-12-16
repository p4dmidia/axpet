export type PartnerType = "embaixador" | "afiliado" | "licenciado";

export type PartnerStatus =
  | "pending_payment"
  | "pending_approval"
  | "active"
  | "inactive"
  | "rejected";

export interface PartnerPlanRow {
  id: string;
  partner_type: PartnerType;
  name: string;
  description: string;
  join_fee: number;
  monthly_fee: number;
  benefits: string;
  is_active: boolean;
  sort_order: number;
}

export interface PartnerRow {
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
  accepted_terms_at: string;
  rejection_reason: string | null;
  asaas_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PartnerMaterialRow {
  id: string;
  partner_type: "all" | PartnerType;
  title: string;
  description: string;
  url: string;
  is_active: boolean;
  created_at: string;
}

export const PARTNER_TYPE_META: Record<
  PartnerType,
  {
    label: string;
    tagline: string;
    badgeClass: string;
    highlight: string;
  }
> = {
  embaixador: {
    label: "Embaixador",
    tagline: "Influenciadores, criadores e apaixonados por pets",
    badgeClass: "bg-[#FF7A00]/15 text-[#D66300]",
    highlight: "Divulgue a AXPet com seu link e cupom exclusivos e ganhe comissão sobre cada venda indicada.",
  },
  afiliado: {
    label: "Afiliado",
    tagline: "Divulgação digital de serviços e produtos pet",
    badgeClass: "bg-[#5B1A7E]/12 text-[#5B1A7E]",
    highlight: "Indique tutores e empresas usando seu link rastreado ou cupom e acompanhe suas comissões.",
  },
  licenciado: {
    label: "Licenciado",
    tagline: "Representante regional + formação de rede em até 3 níveis",
    badgeClass: "bg-[#22A861]/15 text-[#197A46]",
    highlight: "Maior comissão em vendas diretas e ganhos sobre toda a sua rede de Embaixadores, Afiliados e Licenciados.",
  },
};

export const PARTNER_STATUS_META: Record<
  PartnerStatus,
  { label: string; badgeClass: string }
> = {
  pending_payment: {
    label: "Aguardando pagamento",
    badgeClass: "bg-[#FFB800]/20 text-[#9A6B00]",
  },
  pending_approval: {
    label: "Em análise pelo Admin",
    badgeClass: "bg-[#5B1A7E]/12 text-[#5B1A7E]",
  },
  active: {
    label: "Ativo",
    badgeClass: "bg-[#22A861]/15 text-[#197A46]",
  },
  inactive: {
    label: "Inativo",
    badgeClass: "bg-[#6E6A78]/15 text-[#6E6A78]",
  },
  rejected: {
    label: "Recusado",
    badgeClass: "bg-[#E5484D]/15 text-[#E5484D]",
  },
};

export function sanitizePartnerCode(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 16);
}

export function buildDefaultPartnerCode(fullName: string): string {
  const base = sanitizePartnerCode(fullName.split(" ")[0] || "AXPET").slice(0, 8) || "AXPET";
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${base}${rand}`;
}

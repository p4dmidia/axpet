import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  createAsaasCharge,
  ensureAsaasCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";
import {
  buildDefaultPartnerCode,
  sanitizePartnerCode,
  type PartnerType,
} from "@/lib/partners";

const applySchema = z.object({
  planId: z.string().uuid("Selecione um plano válido."),
  documentNumber: z
    .string()
    .trim()
    .min(11, "Informe um CPF ou CNPJ válido.")
    .max(20, "Documento muito longo."),
  phone: z
    .string()
    .trim()
    .min(10, "Informe um WhatsApp/telefone válido.")
    .max(20, "Telefone muito longo."),
  pixKey: z
    .string()
    .trim()
    .min(4, "Informe uma chave PIX válida para recebimento de comissões.")
    .max(120, "Chave PIX muito longa."),
  city: z.string().trim().max(80).optional().default(""),
  state: z.string().trim().max(2).optional().default(""),
  bio: z.string().trim().max(500).optional().default(""),
  desiredCode: z.string().trim().max(20).optional().default(""),
  sponsorCode: z.string().trim().max(32).optional().default(""),
  acceptedTerms: z.literal(true, {
    message: "Você precisa aceitar os termos do Programa de Parceiros.",
  }),
  paymentMethod: z.enum(["pix", "credit_card", "boleto"]).optional().default("pix"),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Faça login ou crie sua conta antes de se inscrever." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const cleanDoc = data.documentNumber.replace(/\D/g, "");
    if (cleanDoc.length !== 11 && cleanDoc.length !== 14) {
      return NextResponse.json(
        { error: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 1. Busca o plano selecionado
    const { data: plan } = await admin
      .from("partner_plans")
      .select("id, partner_type, name, join_fee, monthly_fee, is_active")
      .eq("id", data.planId)
      .eq("is_active", true)
      .maybeSingle();

    if (!plan) {
      return NextResponse.json(
        { error: "Plano de parceiro não encontrado ou inativo." },
        { status: 404 }
      );
    }

    const partnerType = plan.partner_type as PartnerType;
    const cleanCity = data.city.trim();
    const cleanState = data.state.trim().toUpperCase();

    if (partnerType === "licenciado" && (!cleanCity || cleanState.length !== 2)) {
      return NextResponse.json(
        {
          error:
            "Para Licenciado AXPet, informe sua cidade e estado (UF com 2 letras).",
        },
        { status: 400 }
      );
    }

    // 2. Verifica se já existe cadastro de parceiro
    const { data: existing } = await admin
      .from("partners")
      .select("id, status, referral_code, coupon_code")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing && existing.status !== "rejected") {
      return NextResponse.json(
        {
          error:
            existing.status === "active"
              ? "Você já é um parceiro ativo da AXPet!"
              : "Você já possui uma inscrição em andamento.",
        },
        { status: 409 }
      );
    }

    // 3. Perfil do usuário (para gerar código e cliente Asaas)
    const { data: profile } = await admin
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .maybeSingle();

    // 4. Resolve padrinho (sponsor) via campo informado ou cookie axpet_ref
    const cookieStore = await cookies();
    const cookieRef = cookieStore.get("axpet_ref")?.value ?? "";
    const candidateRef = sanitizePartnerCode(data.sponsorCode || cookieRef);

    let sponsorPartnerId: string | null = null;
    if (candidateRef.length >= 3) {
      const { data: sponsor } = await admin
        .from("partners")
        .select("id, user_id, status")
        .or(`referral_code.eq.${candidateRef},coupon_code.eq.${candidateRef}`)
        .eq("status", "active")
        .maybeSingle();

      if (sponsor && sponsor.user_id !== user.id) {
        sponsorPartnerId = sponsor.id;
      }
    }

    // 5. Define código único de indicação e cupom
    let finalCode =
      existing?.referral_code ||
      sanitizePartnerCode(data.desiredCode) ||
      buildDefaultPartnerCode(profile?.full_name || "AXPET");

    if (finalCode.length < 4) {
      finalCode = buildDefaultPartnerCode(profile?.full_name || "AXPET");
    }

    // Garante unicidade do código
    const { data: codeConflict } = await admin
      .from("partners")
      .select("id")
      .or(`referral_code.eq.${finalCode},coupon_code.eq.${finalCode}`)
      .neq("user_id", user.id)
      .maybeSingle();

    if (codeConflict) {
      finalCode = buildDefaultPartnerCode(finalCode);
    }

    const joinFee = Number(plan.join_fee || 0);
    const nextStatus = joinFee > 0 ? "pending_payment" : "pending_approval";

    // 6. Insere ou atualiza parceiro (se reenviando após recusa)
    let partnerId: string;
    if (existing) {
      const { data: updated, error: updErr } = await admin
        .from("partners")
        .update({
          partner_type: partnerType,
          plan_id: plan.id,
          status: nextStatus,
          sponsor_partner_id: sponsorPartnerId,
          document_number: cleanDoc,
          phone: data.phone,
          pix_key: data.pixKey,
          city: cleanCity,
          state: cleanState,
          bio: data.bio,
          accepted_terms_at: new Date().toISOString(),
          rejection_reason: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select("id")
        .single();

      if (updErr || !updated) {
        return NextResponse.json(
          { error: "Erro ao atualizar inscrição: " + (updErr?.message ?? "") },
          { status: 500 }
        );
      }
      partnerId = updated.id;
    } else {
      const { data: inserted, error: insErr } = await admin
        .from("partners")
        .insert({
          user_id: user.id,
          partner_type: partnerType,
          plan_id: plan.id,
          status: nextStatus,
          referral_code: finalCode,
          coupon_code: finalCode,
          sponsor_partner_id: sponsorPartnerId,
          document_number: cleanDoc,
          phone: data.phone,
          pix_key: data.pixKey,
          city: cleanCity,
          state: cleanState,
          bio: data.bio,
          accepted_terms_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (insErr || !inserted) {
        return NextResponse.json(
          { error: "Erro ao salvar inscrição: " + (insErr?.message ?? "") },
          { status: 500 }
        );
      }
      partnerId = inserted.id;
    }

    // 7. Se houver taxa de adesão > 0, cria pagamento Asaas/Sandbox
    let paymentId: string | null = null;
    if (joinFee > 0) {
      const method = data.paymentMethod;
      const billingType =
        method === "pix"
          ? "PIX"
          : method === "boleto"
          ? "BOLETO"
          : "CREDIT_CARD";
      const description = `AXPET — Adesão ${plan.name}`;

      let gatewayPaymentId: string | null = null;
      let invoiceUrl: string | null = null;
      let pixQrCode: string | null = null;
      let pixCopyPaste: string | null = null;

      if (isAsaasConfigured()) {
        const customerId = await ensureAsaasCustomer({
          name: profile?.full_name || "Parceiro AXPET",
          email: profile?.email || user.email || "parceiro@axpet.com.br",
          cpfCnpj: cleanDoc,
        });

        const charge = await createAsaasCharge({
          customerId,
          billingType,
          value: joinFee,
          description,
          externalReference: `partner_plan:${partnerId}`,
        });

        gatewayPaymentId = charge.gatewayPaymentId;
        invoiceUrl = charge.invoiceUrl;
        pixQrCode = charge.pixQrCode;
        pixCopyPaste = charge.pixCopyPaste;
      } else {
        gatewayPaymentId = `sandbox_partner_${Date.now()}`;
        if (method === "pix") {
          pixCopyPaste = `00020126580014br.gov.bcb.pix0136axpet-sandbox-${partnerId.slice(
            0,
            8
          )}5204000053039865406${joinFee.toFixed(
            2
          )}5802BR5913AXPET SANDBOX6009SAO PAULO6304AXPT`;
        }
      }

      const { data: payment, error: payErr } = await admin
        .from("payments")
        .insert({
          payer_id: user.id,
          provider_id: null,
          reference_type: "partner_plan",
          reference_id: partnerId,
          gateway: "asaas",
          gateway_payment_id: gatewayPaymentId,
          method,
          amount_total: joinFee,
          platform_fee: joinFee,
          payment_fee_percent: 0,
          payment_fee_amount: 0,
          ecosystem_fee_percent: 100,
          ecosystem_fee_amount: joinFee,
          provider_net: 0,
          status: "pending",
          pix_qr_code: pixQrCode,
          pix_copy_paste: pixCopyPaste,
          invoice_url: invoiceUrl,
        })
        .select("id")
        .single();

      if (payErr || !payment) {
        return NextResponse.json(
          {
            error:
              "Inscrição criada, mas houve erro ao gerar a cobrança: " +
              (payErr?.message ?? ""),
          },
          { status: 500 }
        );
      }
      paymentId = payment.id;
    }

    // 8. Notifica o usuário
    await admin.from("notifications").insert({
      user_id: user.id,
      title:
        joinFee > 0
          ? "Inscrição de Parceiro criada — conclua o pagamento"
          : "Inscrição no Exército AXPet recebida!",
      body:
        joinFee > 0
          ? `Conclua o pagamento da taxa de adesão (${plan.name}) para enviar seu cadastro para aprovação.`
          : `Recebemos sua inscrição como ${plan.name}. Nossa equipe vai analisar e avisar você por aqui.`,
      link_url: paymentId ? `/pagamento/${paymentId}` : "/parceiros",
    });

    return NextResponse.json({
      partnerId,
      status: nextStatus,
      referralCode: finalCode,
      paymentId,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro interno ao enviar inscrição de parceiro.",
      },
      { status: 500 }
    );
  }
}

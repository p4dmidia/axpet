import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getRuntimeEnv } from "@/lib/env";
import {
  checkCarameloAdminGuard,
  detectAdminTopic,
  type AdminWhitelistTopic,
} from "@/lib/caramelo-admin-guard";

const askSchema = z.object({
  question: z.string().trim().min(2, "Digite uma pergunta.").max(600),
});

function formatBrl(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { data: profile } = await adminClient
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile?.is_admin) {
      return NextResponse.json(
        { error: "Acesso exclusivo de administradores." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = askSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Pergunta inválida." },
        { status: 400 }
      );
    }

    const question = parsed.data.question;
    const admin = createAdminClient();

    // 1. Trava rígida de segurança ANTES de qualquer consulta
    const guard = checkCarameloAdminGuard(question);
    if (!guard.allowed) {
      const refusal =
        guard.refusalMessage ||
        "Por segurança, não posso responder a essa solicitação.";
      const { data: logRow } = await admin
        .from("caramelo_admin_logs")
        .insert({
          admin_id: user.id,
          question,
          answer: refusal,
          query_used: "blocked",
          was_blocked: true,
          block_reason: guard.reason ?? "policy",
        })
        .select("*")
        .single();

      return NextResponse.json({
        answer: refusal,
        wasBlocked: true,
        queryUsed: "blocked",
        log: logRow,
      });
    }

    // 2. Executa exclusivamente a consulta agregada da whitelist (SOMENTE LEITURA)
    const topic: AdminWhitelistTopic = detectAdminTopic(question);
    let metricsSummary = "";

    if (topic === "revenue") {
      const { data: splits } = await admin
        .from("sale_splits")
        .select(
          "gross_amount, payment_fee_amount, ecosystem_fee_amount, partner_commissions_total, axpet_net_amount, provider_net_amount, status"
        )
        .limit(1000);
      const list = splits ?? [];
      const confirmed = list.filter((s) => s.status === "confirmed");
      const sum = (arr: typeof list, field: keyof (typeof list)[number]) =>
        arr.reduce((acc, r) => acc + Number(r[field] || 0), 0);

      metricsSummary = [
        `Total de vendas registradas no livro-razão: ${list.length} (${confirmed.length} confirmadas).`,
        `Volume bruto total: ${formatBrl(sum(list, "gross_amount"))} (confirmado: ${formatBrl(sum(confirmed, "gross_amount"))}).`,
        `Taxas de meios de pagamento: ${formatBrl(sum(list, "payment_fee_amount"))}.`,
        `Taxa do ecossistema AXPet (bruta): ${formatBrl(sum(list, "ecosystem_fee_amount"))}.`,
        `Comissões destinadas a parceiros: ${formatBrl(sum(list, "partner_commissions_total"))}.`,
        `Líquido AXPet: ${formatBrl(sum(list, "axpet_net_amount"))}.`,
        `Repasse líquido aos profissionais/lojas: ${formatBrl(sum(list, "provider_net_amount"))}.`,
      ].join("\n");
    } else if (topic === "partners") {
      const [{ data: partners }, { data: comms }] = await Promise.all([
        admin.from("partners").select("partner_type, status"),
        admin.from("partner_commissions").select("amount, status"),
      ]);
      const pList = partners ?? [];
      const cList = comms ?? [];
      const active = pList.filter((p) => p.status === "active").length;
      const pending = pList.filter((p) => p.status === "pending_approval").length;
      const emb = pList.filter((p) => p.partner_type === "embaixador").length;
      const afi = pList.filter((p) => p.partner_type === "afiliado").length;
      const lic = pList.filter((p) => p.partner_type === "licenciado").length;
      const openComm = cList
        .filter((c) => c.status === "pending" || c.status === "available")
        .reduce((a, c) => a + Number(c.amount || 0), 0);
      const paidComm = cList
        .filter((c) => c.status === "paid")
        .reduce((a, c) => a + Number(c.amount || 0), 0);

      metricsSummary = [
        `Parceiros cadastrados no Exército AXPet: ${pList.length} (${active} ativos, ${pending} aguardando aprovação).`,
        `Distribuição por perfil: ${emb} Embaixador(es), ${afi} Afiliado(s), ${lic} Licenciado(s).`,
        `Comissões em aberto (a liberar/pagar): ${formatBrl(openComm)}.`,
        `Comissões já pagas: ${formatBrl(paidComm)}.`,
      ].join("\n");
    } else if (topic === "events") {
      const [{ data: events }, { data: tickets }] = await Promise.all([
        admin.from("events").select("approval_status"),
        admin.from("event_tickets").select("status, buyer_total, platform_fee"),
      ]);
      const evList = events ?? [];
      const tkList = tickets ?? [];
      const validTk = tkList.filter(
        (t) => t.status === "valid" || t.status === "checked_in"
      );
      const checkedIn = tkList.filter((t) => t.status === "checked_in").length;
      const feeSum = validTk.reduce(
        (a, t) => a + Number(t.platform_fee || 0),
        0
      );

      metricsSummary = [
        `Eventos cadastrados: ${evList.length} (${evList.filter((e) => e.approval_status === "approved").length} aprovados, ${evList.filter((e) => e.approval_status === "pending").length} pendentes).`,
        `Ingressos válidos emitidos: ${validTk.length} (${checkedIn} com check-in já realizado).`,
        `Taxas de ingressos geradas para a AXPet: ${formatBrl(feeSum)}.`,
      ].join("\n");
    } else if (topic === "subscriptions_club") {
      const [{ count: activeSubs }, { count: clubActive }, { count: cachiCount }] =
        await Promise.all([
          admin
            .from("product_subscriptions")
            .select("id", { count: "exact", head: true })
            .eq("status", "active"),
          admin
            .from("club_memberships")
            .select("id", { count: "exact", head: true })
            .eq("status", "active"),
          admin
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("is_cachiblack", true)
            .eq("is_active", true),
        ]);

      metricsSummary = [
        `Assinaturas recorrentes de produtos ativas: ${activeSubs ?? 0}.`,
        `Assinantes ativos do Clube de Descontos AXPet: ${clubActive ?? 0}.`,
        `Produtos ativos na campanha Cachiblack: ${cachiCount ?? 0}.`,
      ].join("\n");
    } else if (topic === "support_moderation") {
      const [
        { count: openSupport },
        { count: openReports },
        { count: pendingProviders },
        { count: pendingPartners },
        { count: pendingEvents },
        { count: pendingCommunity },
      ] = await Promise.all([
        admin
          .from("support_messages")
          .select("id", { count: "exact", head: true })
          .eq("status", "open"),
        admin
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("status", "open"),
        admin
          .from("providers")
          .select("id", { count: "exact", head: true })
          .eq("approval_status", "pending"),
        admin
          .from("partners")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending_approval"),
        admin
          .from("events")
          .select("id", { count: "exact", head: true })
          .eq("approval_status", "pending"),
        admin
          .from("community_members")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
      ]);

      metricsSummary = [
        `Pendências atuais de operação e moderação:`,
        `- Profissionais/empresas aguardando aprovação: ${pendingProviders ?? 0}`,
        `- Parceiros Exército AXPet aguardando aprovação: ${pendingPartners ?? 0}`,
        `- Eventos aguardando aprovação: ${pendingEvents ?? 0}`,
        `- Mensagens abertas no Fale Conosco: ${openSupport ?? 0}`,
        `- Denúncias abertas: ${openReports ?? 0}`,
        `- Pedidos pendentes na Comunidade Pet: ${pendingCommunity ?? 0}`,
      ].join("\n");
    } else {
      const [
        { count: usersCount },
        { count: petsCount },
        { count: provApproved },
        { count: appointmentsCount },
        { count: ordersCount },
        { count: activePartners },
      ] = await Promise.all([
        admin.from("profiles").select("id", { count: "exact", head: true }),
        admin.from("pets").select("id", { count: "exact", head: true }),
        admin
          .from("providers")
          .select("id", { count: "exact", head: true })
          .eq("approval_status", "approved"),
        admin.from("appointments").select("id", { count: "exact", head: true }),
        admin.from("orders").select("id", { count: "exact", head: true }),
        admin
          .from("partners")
          .select("id", { count: "exact", head: true })
          .eq("status", "active"),
      ]);

      metricsSummary = [
        `Resumo geral da operação AXPet:`,
        `- Usuários cadastrados: ${usersCount ?? 0}`,
        `- Pets cadastrados: ${petsCount ?? 0}`,
        `- Empresas/profissionais aprovados: ${provApproved ?? 0}`,
        `- Agendamentos registrados: ${appointmentsCount ?? 0}`,
        `- Pedidos na Loja Pet: ${ordersCount ?? 0}`,
        `- Parceiros ativos no Exército AXPet: ${activePartners ?? 0}`,
      ].join("\n");
    }

    // 3. Opcionalmente sintetiza com Gemini mantendo 100% os números reais
    let finalAnswer = metricsSummary;
    const geminiKey = getRuntimeEnv("GEMINI_API_KEY")?.trim();
    if (geminiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: "Você é o Caramelo Admin, assistente executivo somente-leitura da AXPet. Responda de forma objetiva em português usando EXCLUSIVAMENTE os números reais fornecidos abaixo. Nunca invente dados, nunca mencione código, banco, stack, chaves ou dados pessoais.",
                  },
                ],
              },
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `Pergunta do Admin: ${question}\n\nDados reais agregados:\n${metricsSummary}`,
                    },
                  ],
                },
              ],
              generationConfig: { temperature: 0.2, maxOutputTokens: 320 },
            }),
          }
        );
        const data = await res.json();
        const aiText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        if (aiText) {
          finalAnswer = aiText;
        }
      } catch {
        // mantém metricsSummary direto do banco
      }
    }

    const { data: logRow } = await admin
      .from("caramelo_admin_logs")
      .insert({
        admin_id: user.id,
        question,
        answer: finalAnswer,
        query_used: topic,
        was_blocked: false,
      })
      .select("*")
      .single();

    return NextResponse.json({
      answer: finalAnswer,
      wasBlocked: false,
      queryUsed: topic,
      log: logRow,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao consultar Caramelo Admin.",
      },
      { status: 500 }
    );
  }
}

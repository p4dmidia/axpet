import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getRuntimeEnv } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const chatSchema = z.object({
  message: z.string().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

export interface CarameloRecommendation {
  kind: "provider" | "product";
  title: string;
  subtitle: string;
  href: string;
  cta: string;
}

const SYMPTOM_KEYWORDS = [
  "vomito",
  "vômito",
  "vomitando",
  "diarreia",
  "diarréia",
  "febre",
  "convuls",
  "sangue",
  "sangramento",
  "mancando",
  "nao come",
  "não come",
  "apatico",
  "apático",
  "tosse",
  "ferida",
  "envenen",
  "doente",
  "dor",
  "machuc",
  "olho inchado",
  "passando mal",
  "nao esta bem",
  "não está bem",
  "sintoma",
  "coceira",
  "tremendo",
  "desmai",
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function hasVetSymptoms(text: string): boolean {
  const norm = normalize(text);
  return SYMPTOM_KEYWORDS.some((kw) => norm.includes(normalize(kw)));
}

function scoreOverlap(query: string, text: string): number {
  const qTokens = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  if (qTokens.length === 0) return 0;
  const target = normalize(text);
  let score = 0;
  for (const tok of qTokens) {
    if (target.includes(tok)) score += 1;
  }
  return score;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipAllowed = await checkRateLimit({
      bucket: `caramelo:ip:${ip}`,
      maxHits: 20,
      windowSeconds: 600,
    });
    if (!ipAllowed) {
      return NextResponse.json(
        {
          error:
            "Muitas mensagens em poucos minutos! Aguarde alguns instantes antes de falar novamente com o Caramelo IA.",
        },
        { status: 429 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user?.id) {
      const userAllowed = await checkRateLimit({
        bucket: `caramelo:user:${user.id}`,
        maxHits: 20,
        windowSeconds: 600,
      });
      if (!userAllowed) {
        return NextResponse.json(
          {
            error:
              "Você atingiu o limite temporário de mensagens do Caramelo IA. Tente novamente em alguns minutos!",
          },
          { status: 429 }
        );
      }
    }

    const body = await request.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Envie uma mensagem válida." },
        { status: 400 }
      );
    }

    const { message, history } = parsed.data;
    const normMsg = normalize(message);
    const vetAlert = hasVetSymptoms(message);

    const [
      settingsRes,
      providersRes,
      servicesRes,
      productsRes,
      eventsRes,
      helpRes,
      kbRes,
    ] = await Promise.all([
      supabase
        .from("platform_settings")
        .select(
          "caramelo_system_prompt, caramelo_welcome_message, telepet_url, revista_url"
        )
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("providers")
        .select(
          "id, slug, business_name, type, description, address_neighborhood, address_city, rating_avg, serves_at_home"
        )
        .eq("approval_status", "approved")
        .order("rating_avg", { ascending: false })
        .limit(12),
      supabase
        .from("services")
        .select(
          "id, provider_id, name, price, categories(slug, name), providers(id, slug, business_name, address_neighborhood, address_city)"
        )
        .eq("is_active", true)
        .limit(30),
      supabase
        .from("products")
        .select(
          "id, name, price, promo_price, stock_qty, categories(slug, name), providers(business_name)"
        )
        .eq("is_active", true)
        .gt("stock_qty", 0)
        .limit(20),
      supabase
        .from("events")
        .select("id, slug, title, category, starts_at, city, is_online")
        .eq("approval_status", "approved")
        .eq("is_published", true)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(6),
      supabase
        .from("help_articles")
        .select("title, content, audience")
        .eq("is_active", true)
        .limit(25),
      createAdminClient()
        .from("caramelo_knowledge_docs")
        .select("title, category, content")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(20),
    ]);

    const systemPrompt =
      settingsRes.data?.caramelo_system_prompt ||
      "Você é o Caramelo IA, assistente virtual da AXPET. Seja acolhedor, natural, direto e nunca dê diagnóstico veterinário.";
    const telepetUrl = (settingsRes.data?.telepet_url || "").trim();
    const providers = providersRes.data ?? [];
    const services = servicesRes.data ?? [];
    const products = productsRes.data ?? [];
    const events = eventsRes.data ?? [];
    const helpArticles = helpRes.data ?? [];
    const kbDocs = kbRes.data ?? [];

    // RAG leve: seleciona documentos da base de conhecimento e FAQ mais relevantes
    const rankedKb = kbDocs
      .map((d) => ({
        title: d.title as string,
        content: d.content as string,
        score: scoreOverlap(message, `${d.title} ${d.category} ${d.content}`),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    const rankedHelp = helpArticles
      .map((h) => ({
        title: h.title as string,
        content: h.content as string,
        score: scoreOverlap(message, `${h.title} ${h.content}`),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    // Recomendações reais do banco conforme intenção do tutor
    const recommendations: CarameloRecommendation[] = [];

    if (vetAlert && telepetUrl) {
      recommendations.push({
        kind: "provider",
        title: "TelePet — Telemedicina Veterinária",
        subtitle: "Atendimento veterinário online rápido para orientar seu pet agora",
        href: telepetUrl,
        cta: "Acessar TelePet",
      });
    }

    if (
      vetAlert ||
      normMsg.includes("vet") ||
      normMsg.includes("vacina") ||
      normMsg.includes("consulta")
    ) {
      const vetServices = services.filter((s) => {
        const cat = s.categories as unknown as { slug?: string } | null;
        return cat?.slug === "veterinario";
      });
      for (const s of vetServices.slice(0, 2)) {
        const prov = s.providers as unknown as {
          id: string;
          slug: string;
          business_name: string;
          address_neighborhood: string | null;
          address_city: string | null;
        } | null;
        if (!prov) continue;
        recommendations.push({
          kind: "provider",
          title: prov.business_name,
          subtitle: `${s.name} • R$ ${Number(s.price).toFixed(2)} • ${
            prov.address_neighborhood || prov.address_city || "AXPET"
          }`,
          href: `/agendar/${prov.id}?servico=${s.id}`,
          cta: "Agendar veterinário",
        });
      }
    }

    if (
      normMsg.includes("evento") ||
      normMsg.includes("feira") ||
      normMsg.includes("ingresso") ||
      normMsg.includes("encontro") ||
      normMsg.includes("caominhada")
    ) {
      for (const ev of events.slice(0, 2)) {
        recommendations.push({
          kind: "provider",
          title: ev.title as string,
          subtitle: `${ev.category} • ${new Date(
            ev.starts_at as string
          ).toLocaleDateString("pt-BR")} • ${
            ev.is_online ? "Online" : ev.city || "Comunidade Pet"
          }`,
          href: `/comunidade/eventos/${ev.slug}`,
          cta: "Ver evento",
        });
      }
    }

    if (
      normMsg.includes("banho") ||
      normMsg.includes("tosa") ||
      normMsg.includes("passea") ||
      normMsg.includes("passeio") ||
      normMsg.includes("adestra") ||
      normMsg.includes("hotel") ||
      normMsg.includes("creche") ||
      normMsg.includes("cuidador") ||
      normMsg.includes("servico") ||
      normMsg.includes("agendar")
    ) {
      const matched = services.filter((s) => {
        const cat = s.categories as unknown as {
          slug?: string;
          name?: string;
        } | null;
        const text = normalize(`${s.name} ${cat?.name ?? ""} ${cat?.slug ?? ""}`);
        return (
          (normMsg.includes("banho") && text.includes("banho")) ||
          (normMsg.includes("tosa") && text.includes("tosa")) ||
          (normMsg.includes("passe") && text.includes("passe")) ||
          (normMsg.includes("adestra") && text.includes("adestra")) ||
          (normMsg.includes("hotel") && text.includes("hotel")) ||
          (normMsg.includes("creche") && text.includes("creche"))
        );
      });

      const list = matched.length > 0 ? matched : services;
      for (const s of list.slice(0, 3)) {
        const prov = s.providers as unknown as {
          id: string;
          slug: string;
          business_name: string;
          address_neighborhood: string | null;
        } | null;
        if (!prov) continue;
        if (recommendations.some((r) => r.href.includes(s.id))) continue;
        recommendations.push({
          kind: "provider",
          title: `${s.name} — ${prov.business_name}`,
          subtitle: `R$ ${Number(s.price).toFixed(2)} • ${
            prov.address_neighborhood || "Ver página"
          }`,
          href: `/agendar/${prov.id}?servico=${s.id}`,
          cta: "Agendar agora",
        });
      }
    }

    if (
      normMsg.includes("racao") ||
      normMsg.includes("petisco") ||
      normMsg.includes("brinquedo") ||
      normMsg.includes("shampoo") ||
      normMsg.includes("produto") ||
      normMsg.includes("comprar") ||
      normMsg.includes("loja") ||
      normMsg.includes("cachiblack") ||
      normMsg.includes("assinatura")
    ) {
      const matchedProds = products.filter((p) => {
        const cat = p.categories as unknown as { name?: string } | null;
        const text = normalize(`${p.name} ${cat?.name ?? ""}`);
        return (
          (normMsg.includes("racao") && text.includes("racao")) ||
          (normMsg.includes("petisco") && text.includes("petisco")) ||
          (normMsg.includes("brinquedo") && text.includes("brinquedo")) ||
          (normMsg.includes("shampoo") && text.includes("shampoo"))
        );
      });
      const list = matchedProds.length > 0 ? matchedProds : products;
      for (const p of list.slice(0, 3)) {
        const prov = p.providers as unknown as { business_name: string } | null;
        const finalPrice = Number(p.promo_price ?? p.price);
        recommendations.push({
          kind: "product",
          title: p.name,
          subtitle: `R$ ${finalPrice.toFixed(2)} • ${
            prov?.business_name ?? "Loja AXPET"
          }`,
          href: `/loja/produto/${p.id}`,
          cta: "Ver produto",
        });
      }
    }

    // Se GEMINI_API_KEY estiver configurada, chama Google Gemini 2.5 Flash com RAG completo
    const geminiKey = getRuntimeEnv("GEMINI_API_KEY")?.trim();
    if (geminiKey) {
      const ragContext = [
        "BASE DE CONHECIMENTO OFICIAL AXPET:",
        ...rankedKb.map((d) => `### ${d.title}\n${d.content.slice(0, 1200)}`),
        "CENTRAL DE AJUDA (FAQ):",
        ...rankedHelp.map((h) => `- ${h.title}: ${h.content.slice(0, 400)}`),
        "PRÓXIMOS EVENTOS PET:",
        ...events.map(
          (ev) =>
            `- ${ev.title} (${ev.category}) em ${new Date(
              ev.starts_at as string
            ).toLocaleDateString("pt-BR")} (${ev.is_online ? "Online" : ev.city})`
        ),
        "SERVIÇOS REAIS NA AXPET:",
        ...services.slice(0, 12).map((s) => {
          const prov = s.providers as unknown as {
            business_name: string;
            address_city: string | null;
          } | null;
          return `- ${s.name} por ${prov?.business_name ?? ""} (${
            prov?.address_city ?? ""
          }) — R$ ${Number(s.price).toFixed(2)}`;
        }),
        "PRODUTOS REAIS NA LOJA:",
        ...products.slice(0, 10).map((p) => {
          const prov = p.providers as unknown as { business_name: string } | null;
          return `- ${p.name} (${prov?.business_name ?? ""}) — R$ ${Number(
            p.promo_price ?? p.price
          ).toFixed(2)}`;
        }),
        telepetUrl ? `LINK TELEPET (TELEMEDICINA): ${telepetUrl}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const safetyRule =
        "REGRAS INVIOLÁVEIS: 1) Nunca dê diagnóstico veterinário nem prescreva medicamentos. Se o tutor relatar sintomas ou mal-estar, acolha com empatia, oriente procurar atendimento veterinário imediatamente e recomende a TelePet (se disponível) + veterinários cadastrados na AXPET. 2) Fale de forma natural, calorosa, humana e objetiva em português do Brasil (máximo 5 linhas).";

      const geminiContents = [
        ...history.slice(-6).map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.content }],
        })),
        { role: "user", parts: [{ text: message }] },
      ];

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
                    text: `${systemPrompt}\n\n${safetyRule}\n\n${ragContext}`,
                  },
                ],
              },
              contents: geminiContents,
              generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 380,
              },
            }),
          }
        );

        const data = await res.json();
        const aiText =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        if (aiText) {
          return NextResponse.json({
            reply: aiText,
            recommendations: recommendations.slice(0, 3),
            vetAlert,
            aiMode: "gemini",
          });
        }
      } catch {
        // Fallback automático abaixo se a API externa oscilar
      }
    }

    // Fallback inteligente usando Base de Conhecimento + FAQ + Catálogo real
    let fallbackReply = "";
    const bestKb = rankedKb[0]?.score > 0 ? rankedKb[0] : null;
    const bestHelp = rankedHelp[0]?.score > 0 ? rankedHelp[0] : null;

    if (vetAlert) {
      fallbackReply = `Sinto muito que seu pet não esteja bem! 🐾 Como assistente virtual, não posso dar diagnóstico veterinário nem indicar remédios. O mais seguro agora é buscar orientação de um médico veterinário${
        telepetUrl ? " — você pode falar agora pela TelePet ou" : " —"
      } agendar com um veterinário verificado da AXPET logo abaixo:`;
    } else if (bestHelp && bestHelp.score >= (bestKb?.score ?? 0)) {
      fallbackReply = `${bestHelp.content.slice(0, 380)} 🐾`;
    } else if (bestKb) {
      fallbackReply = `${bestKb.content.slice(0, 380)} 🐾`;
    } else if (recommendations.some((r) => r.kind === "product")) {
      fallbackReply =
        "Separei alguns produtos reais com estoque na Loja AXPET para você! 🛍️ Clique em qualquer opção abaixo para ver detalhes ou assinar com desconto:";
    } else if (recommendations.length > 0) {
      fallbackReply =
        "Encontrei ótimas opções verificadas na AXPET! 🐾 Clique abaixo para conferir:";
    } else {
      const topProv = providers[0];
      fallbackReply = `Oi! Eu sou o Caramelo IA 🐾 Posso te ajudar a agendar serviços, encontrar produtos, eventos pet, tirar dúvidas sobre o Clube AXPet ou o Programa de Parceiros.${
        topProv
          ? ` Por exemplo, ${topProv.business_name} está super bem avaliado!`
          : ""
      } Como posso te ajudar hoje?`;
    }

    return NextResponse.json({
      reply: fallbackReply,
      recommendations: recommendations.slice(0, 3),
      vetAlert,
      aiMode: "local_rag",
    });
  } catch {
    return NextResponse.json(
      { error: "Ops! O Caramelo tropeçou na coleira. Tente novamente." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getRuntimeEnv } from "@/lib/env";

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

export async function POST(request: Request) {
  try {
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

    const supabase = await createClient();
    const [settingsRes, providersRes, servicesRes, productsRes] =
      await Promise.all([
        supabase
          .from("platform_settings")
          .select("caramelo_system_prompt, caramelo_welcome_message")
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
      ]);

    const systemPrompt =
      settingsRes.data?.caramelo_system_prompt ||
      "Você é o Caramelo IA, assistente virtual da AXPET. Nunca dê diagnóstico veterinário.";
    const providers = providersRes.data ?? [];
    const services = servicesRes.data ?? [];
    const products = productsRes.data ?? [];

    // Monta recomendações reais do banco conforme a intenção do tutor
    const recommendations: CarameloRecommendation[] = [];

    if (vetAlert || normMsg.includes("vet") || normMsg.includes("vacina") || normMsg.includes("consulta")) {
      const vetServices = services.filter((s) => {
        const cat = s.categories as unknown as { slug?: string } | null;
        return cat?.slug === "veterinario";
      });
      for (const s of vetServices.slice(0, 3)) {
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
      normMsg.includes("loja")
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

    // Se GEMINI_API_KEY estiver configurada, chama Google Gemini 2.5 Flash
    const geminiKey = getRuntimeEnv("GEMINI_API_KEY")?.trim();
    if (geminiKey) {
      const catalogContext = [
        "PROFISSIONAIS E SERVIÇOS REAIS NA AXPET:",
        ...services.slice(0, 15).map((s) => {
          const prov = s.providers as unknown as {
            business_name: string;
            address_neighborhood: string | null;
            address_city: string | null;
          } | null;
          return `- ${s.name} por ${prov?.business_name ?? ""} (${
            prov?.address_neighborhood ?? ""
          }, ${prov?.address_city ?? ""}) — R$ ${Number(s.price).toFixed(2)}`;
        }),
        "PRODUTOS REAIS NA LOJA AXPET:",
        ...products.slice(0, 12).map((p) => {
          const prov = p.providers as unknown as { business_name: string } | null;
          return `- ${p.name} (${prov?.business_name ?? ""}) — R$ ${Number(
            p.promo_price ?? p.price
          ).toFixed(2)}`;
        }),
      ].join("\n");

      const safetyRule =
        "REGRA INVIOLÁVEL: Nunca dê diagnóstico veterinário nem prescreva remédios. Se o tutor relatar qualquer sintoma ou mal-estar, oriente procurar um médico veterinário imediatamente e indique os veterinários da AXPET. Responda de forma calorosa, curta (máximo 4 linhas) e em português do Brasil.";

      const geminiContents = [
        ...history.slice(-6).map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.content }],
        })),
        { role: "user", parts: [{ text: message }] },
      ];

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: `${systemPrompt}\n\n${safetyRule}\n\n${catalogContext}`,
                  },
                ],
              },
              contents: geminiContents,
              generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 320,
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

    // Resposta inteligente conectada ao banco (quando GEMINI_API_KEY não está configurada)
    let fallbackReply = "";
    if (vetAlert) {
      fallbackReply =
        "Sinto muito que seu pet não esteja bem! 🐾 Eu não posso dar diagnóstico veterinário nem indicar medicamentos. O mais seguro é procurar um médico veterinário o quanto antes — separei abaixo opções verificadas na AXPET para você agendar agora:";
    } else if (recommendations.some((r) => r.kind === "product")) {
      fallbackReply =
        "Olha só o que encontrei na Loja AXPET para o seu pet! 🛍️ Todos esses produtos estão com estoque disponível — clique em qualquer um para ver detalhes ou adicionar ao carrinho:";
    } else if (recommendations.some((r) => r.kind === "provider")) {
      fallbackReply =
        "Encontrei ótimas opções verificadas na AXPET! 🐾 Você pode clicar direto abaixo para escolher o melhor dia e horário:";
    } else {
      const topProv = providers[0];
      fallbackReply = `Oi! Eu sou o Caramelo IA 🐾 Posso te ajudar a encontrar serviços perto de você (como Banho & Tosa, Veterinário ou Passeador), indicar produtos da nossa Loja Pet ou explicar como agendar na AXPET.${
        topProv
          ? ` Por exemplo, o ${topProv.business_name} está super bem avaliado!`
          : ""
      } O que você procura hoje?`;
    }

    return NextResponse.json({
      reply: fallbackReply,
      recommendations: recommendations.slice(0, 3),
      vetAlert,
      aiMode: "local_catalog",
    });
  } catch {
    return NextResponse.json(
      { error: "Ops! O Caramelo tropeçou na coleira. Tente novamente." },
      { status: 500 }
    );
  }
}

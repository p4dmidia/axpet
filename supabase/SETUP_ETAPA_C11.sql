-- ============================================================================
-- AXPET — SETUP ETAPA C.11 (Caramelo IA — Base de Conhecimento)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.caramelo_knowledge_docs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Geral',
  source_type text NOT NULL DEFAULT 'text' CHECK (source_type IN ('text', 'txt', 'pdf')),
  file_name text,
  content text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_caramelo_kb_active
  ON public.caramelo_knowledge_docs(is_active, updated_at DESC);

-- Seed inicial idempotente com diretrizes oficiais da AXPet
INSERT INTO public.caramelo_knowledge_docs (title, category, source_type, content, is_active)
SELECT
  'Guia Oficial do Ecossistema AXPet',
  'Plataforma',
  'text',
  E'A AXPet é o ecossistema pet completo: Rede Social Pet (feed, stories, reels), Busca e Agendamento de serviços (banho e tosa, veterinários, passeadores, creches), Loja Pet (compras avulsas e assinaturas recorrentes de 15/30/45/60 dias), Comunidade Pet com Eventos e Ingressos em QR Code, Clube de Descontos, Pontos, Cashback, Cachiblack e Programa de Parceiros Exército AXPet (Embaixador, Afiliado e Licenciado).',
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.caramelo_knowledge_docs WHERE title = 'Guia Oficial do Ecossistema AXPet'
);

ALTER TABLE public.caramelo_knowledge_docs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "caramelo_kb_select_active_or_admin" ON public.caramelo_knowledge_docs;
CREATE POLICY "caramelo_kb_select_active_or_admin" ON public.caramelo_knowledge_docs FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "caramelo_kb_admin_all" ON public.caramelo_knowledge_docs;
CREATE POLICY "caramelo_kb_admin_all" ON public.caramelo_knowledge_docs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.caramelo_knowledge_docs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.caramelo_knowledge_docs TO authenticated;
GRANT ALL PRIVILEGES ON public.caramelo_knowledge_docs TO service_role;

NOTIFY pgrst, 'reload schema';

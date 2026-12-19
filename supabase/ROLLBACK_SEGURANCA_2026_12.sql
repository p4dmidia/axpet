-- ============================================================================
-- AXPET — ROLLBACK DA AUDITORIA DE SEGURANÇA (2026-12)
-- Desfaz TODAS as alterações de SETUP_SEGURANCA_2026_12.sql e restaura o banco
-- exatamente como estava no snapshot POLICIES_ANTES_2026_12.txt.
-- ============================================================================

-- ============================================================================
-- ROLLBACK ETAPA 2
-- ============================================================================
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT SELECT ON public.providers TO anon, authenticated;

DROP POLICY IF EXISTS "caramelo_kb_select_active_or_admin" ON public.caramelo_knowledge_docs;
CREATE POLICY "caramelo_kb_select_active_or_admin"
  ON public.caramelo_knowledge_docs
  FOR SELECT
  USING ((is_active = true) OR public.is_admin());

NOTIFY pgrst, 'reload schema';

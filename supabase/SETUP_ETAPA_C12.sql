-- ============================================================================
-- AXPET — SETUP ETAPA C.12 (Caramelo Admin — Assistente Gerencial Seguro)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.caramelo_admin_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer text NOT NULL,
  query_used text NOT NULL DEFAULT 'overview',
  was_blocked boolean NOT NULL DEFAULT false,
  block_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_caramelo_admin_logs_created
  ON public.caramelo_admin_logs(created_at DESC);

ALTER TABLE public.caramelo_admin_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "caramelo_admin_logs_admin_only" ON public.caramelo_admin_logs;
CREATE POLICY "caramelo_admin_logs_admin_only" ON public.caramelo_admin_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, DELETE ON public.caramelo_admin_logs TO authenticated;
GRANT ALL PRIVILEGES ON public.caramelo_admin_logs TO service_role;

NOTIFY pgrst, 'reload schema';

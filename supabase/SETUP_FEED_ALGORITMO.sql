-- ============================================================================
-- AXPET — SETUP FEED ALGORITMO (Sinais de Interesse "Para seu Pet" + Base p/ Ads)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_interest_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  signal_kind text NOT NULL CHECK (signal_kind IN ('species', 'breed', 'author', 'city', 'topic')),
  signal_value text NOT NULL,
  weight numeric(8,2) NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, signal_kind, signal_value)
);

CREATE INDEX IF NOT EXISTS idx_user_interest_user_weight
  ON public.user_interest_signals(user_id, weight DESC);

-- Índice para segmentação futura de Ads por espécie, raça, cidade ou tema
CREATE INDEX IF NOT EXISTS idx_user_interest_ads_segment
  ON public.user_interest_signals(signal_kind, signal_value, weight DESC);

ALTER TABLE public.user_interest_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "interest_signals_manage_own" ON public.user_interest_signals;
CREATE POLICY "interest_signals_manage_own" ON public.user_interest_signals FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_interest_signals TO authenticated;
GRANT ALL PRIVILEGES ON public.user_interest_signals TO service_role;

NOTIFY pgrst, 'reload schema';

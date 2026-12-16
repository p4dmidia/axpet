-- ============================================================================
-- AXPET — SETUP ETAPA C.3 (Taxas do Ecossistema e Livro-Razão sale_splits)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Taxas editáveis no Admin (padrão oficial AXPet)
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS fee_pix_percent numeric(5,2) NOT NULL DEFAULT 0.99,
  ADD COLUMN IF NOT EXISTS fee_credit_card_percent numeric(5,2) NOT NULL DEFAULT 4.99,
  ADD COLUMN IF NOT EXISTS fee_boleto_percent numeric(5,2) NOT NULL DEFAULT 3.99,
  ADD COLUMN IF NOT EXISTS ecosystem_fee_percent numeric(5,2) NOT NULL DEFAULT 10.00;

-- 2. Evolução aditiva da tabela payments (suporte a boleto e detalhamento de taxas)
ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_method_check;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_method_check
  CHECK (method IN ('pix', 'credit_card', 'boleto'));

ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_reference_type_check;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_reference_type_check
  CHECK (reference_type IN (
    'appointment',
    'order_group',
    'partner_plan',
    'event_order',
    'subscription',
    'club_subscription',
    'ad_credits'
  ));

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_fee_percent numeric(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_fee_amount numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ecosystem_fee_percent numeric(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ecosystem_fee_amount numeric(10,2) NOT NULL DEFAULT 0;

-- 3. Livro-razão de divisão de cada venda (para onde foi cada centavo)
CREATE TABLE IF NOT EXISTS public.sale_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  reference_type text NOT NULL,
  reference_id uuid NOT NULL,
  provider_id uuid REFERENCES public.providers(id) ON DELETE SET NULL,
  payer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('pix', 'credit_card', 'boleto')),
  gross_amount numeric(10,2) NOT NULL,
  payment_fee_percent numeric(5,2) NOT NULL DEFAULT 0,
  payment_fee_amount numeric(10,2) NOT NULL DEFAULT 0,
  ecosystem_fee_percent numeric(5,2) NOT NULL DEFAULT 0,
  ecosystem_fee_amount numeric(10,2) NOT NULL DEFAULT 0,
  provider_net_amount numeric(10,2) NOT NULL DEFAULT 0,
  partner_commissions_total numeric(10,2) NOT NULL DEFAULT 0,
  axpet_net_amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'refunded')),
  breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sale_splits_payment ON public.sale_splits(payment_id);
CREATE INDEX IF NOT EXISTS idx_sale_splits_provider ON public.sale_splits(provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sale_splits_created ON public.sale_splits(created_at DESC);

ALTER TABLE public.sale_splits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sale_splits_select_parties" ON public.sale_splits;
CREATE POLICY "sale_splits_select_parties" ON public.sale_splits FOR SELECT
  USING (
    payer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = sale_splits.provider_id AND pr.user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "sale_splits_insert_auth" ON public.sale_splits;
CREATE POLICY "sale_splits_insert_auth" ON public.sale_splits FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL OR public.is_admin());

DROP POLICY IF EXISTS "sale_splits_update_admin" ON public.sale_splits;
CREATE POLICY "sale_splits_update_admin" ON public.sale_splits FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. GRANTS e RELOAD SCHEMA
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sale_splits TO authenticated;
GRANT ALL PRIVILEGES ON public.sale_splits TO service_role;
NOTIFY pgrst, 'reload schema';

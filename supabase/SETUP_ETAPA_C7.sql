-- ============================================================================
-- AXPET — SETUP ETAPA C.7 (Assinaturas e Compras Recorrentes no Marketplace)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Evolução aditiva da tabela products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS allows_subscription boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS subscription_discount_percent numeric(5,2) NOT NULL DEFAULT 0;

-- 2. Assinaturas recorrentes de produtos
CREATE TABLE IF NOT EXISTS public.product_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity int NOT NULL DEFAULT 1 CHECK (quantity > 0),
  interval_days int NOT NULL DEFAULT 30 CHECK (interval_days IN (15, 30, 45, 60)),
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  discount_percent numeric(5,2) NOT NULL DEFAULT 0,
  final_price numeric(10,2) NOT NULL DEFAULT 0,
  delivery_method text NOT NULL DEFAULT 'pickup'
    CHECK (delivery_method IN ('pickup', 'local_delivery')),
  delivery_address jsonb,
  payment_method text NOT NULL DEFAULT 'pix'
    CHECK (payment_method IN ('pix', 'credit_card', 'boleto')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'cancelled')),
  next_billing_date date NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days'),
  last_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  asaas_subscription_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_subscriptions_tutor
  ON public.product_subscriptions(tutor_id, status, next_billing_date);
CREATE INDEX IF NOT EXISTS idx_product_subscriptions_provider
  ON public.product_subscriptions(provider_id, status);
CREATE INDEX IF NOT EXISTS idx_product_subscriptions_due
  ON public.product_subscriptions(status, next_billing_date);

-- 3. RLS
ALTER TABLE public.product_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_subs_select_parties" ON public.product_subscriptions;
CREATE POLICY "product_subs_select_parties" ON public.product_subscriptions FOR SELECT
  USING (
    tutor_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = product_subscriptions.provider_id AND pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "product_subs_insert_tutor" ON public.product_subscriptions;
CREATE POLICY "product_subs_insert_tutor" ON public.product_subscriptions FOR INSERT
  WITH CHECK (tutor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "product_subs_update_tutor_or_admin" ON public.product_subscriptions;
CREATE POLICY "product_subs_update_tutor_or_admin" ON public.product_subscriptions FOR UPDATE
  USING (tutor_id = auth.uid() OR public.is_admin())
  WITH CHECK (tutor_id = auth.uid() OR public.is_admin());

-- 4. GRANTS e RELOAD SCHEMA
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_subscriptions TO authenticated;
GRANT ALL PRIVILEGES ON public.product_subscriptions TO service_role;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- AXPET — SETUP ETAPA C.8 (Clube de Descontos, Pontos, Cashback e Cachiblack)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Regras globais do Clube, Fidelidade e Cachiblack no Admin
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS club_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS club_monthly_price numeric(10,2) NOT NULL DEFAULT 19.90,
  ADD COLUMN IF NOT EXISTS club_default_discount_percent numeric(5,2) NOT NULL DEFAULT 5.00,
  ADD COLUMN IF NOT EXISTS loyalty_point_value_brl numeric(10,4) NOT NULL DEFAULT 0.05,
  ADD COLUMN IF NOT EXISTS loyalty_max_redeem_percent numeric(5,2) NOT NULL DEFAULT 50.00,
  ADD COLUMN IF NOT EXISTS cachiblack_title text NOT NULL DEFAULT 'Cachiblack AXPet — Ofertas Relâmpago',
  ADD COLUMN IF NOT EXISTS cachiblack_active boolean NOT NULL DEFAULT true;

-- 2. Escolha de programa de fidelidade e desconto do Clube por Empresa
ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS loyalty_mode text NOT NULL DEFAULT 'none'
    CHECK (loyalty_mode IN ('none', 'points', 'cashback', 'both')),
  ADD COLUMN IF NOT EXISTS cashback_percent numeric(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS points_per_brl numeric(6,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS club_discount_percent numeric(5,2) NOT NULL DEFAULT 0;

-- 3. Ofertas Cachiblack nos produtos (curadoria / tempo limitado)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_cachiblack boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cachiblack_price numeric(10,2),
  ADD COLUMN IF NOT EXISTS cachiblack_ends_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_products_cachiblack
  ON public.products(is_cachiblack, is_active, cachiblack_ends_at);

-- 4. Assinaturas do Clube de Descontos AXPet
CREATE TABLE IF NOT EXISTS public.club_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'active', 'cancelled', 'expired')),
  monthly_price numeric(10,2) NOT NULL DEFAULT 0,
  started_at timestamptz,
  expires_at timestamptz,
  asaas_subscription_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Carteira de Pontos e Cashback por Tutor e por Loja
CREATE TABLE IF NOT EXISTS public.loyalty_wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  points_balance int NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  cashback_balance numeric(10,2) NOT NULL DEFAULT 0 CHECK (cashback_balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tutor_id, provider_id)
);

CREATE INDEX IF NOT EXISTS idx_loyalty_wallets_tutor
  ON public.loyalty_wallets(tutor_id);

-- 6. Extrato de movimentações de Pontos e Cashback
CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid NOT NULL REFERENCES public.loyalty_wallets(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('earn_points', 'redeem_points', 'earn_cashback', 'redeem_cashback')),
  points_delta int NOT NULL DEFAULT 0,
  cashback_delta numeric(10,2) NOT NULL DEFAULT 0,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_tx_tutor
  ON public.loyalty_transactions(tutor_id, created_at DESC);

-- 7. RLS
ALTER TABLE public.club_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_select_own_or_admin" ON public.club_memberships;
CREATE POLICY "club_select_own_or_admin" ON public.club_memberships FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "club_manage_own_or_admin" ON public.club_memberships;
CREATE POLICY "club_manage_own_or_admin" ON public.club_memberships FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "wallets_select_parties" ON public.loyalty_wallets;
CREATE POLICY "wallets_select_parties" ON public.loyalty_wallets FOR SELECT
  USING (
    tutor_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = loyalty_wallets.provider_id AND pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "loyalty_tx_select_parties" ON public.loyalty_transactions;
CREATE POLICY "loyalty_tx_select_parties" ON public.loyalty_transactions FOR SELECT
  USING (
    tutor_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = loyalty_transactions.provider_id AND pr.user_id = auth.uid()
    )
  );

-- 8. GRANTS e RELOAD SCHEMA
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_memberships, public.loyalty_wallets, public.loyalty_transactions TO authenticated;
GRANT ALL PRIVILEGES ON public.club_memberships, public.loyalty_wallets, public.loyalty_transactions TO service_role;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- AXPET — SETUP ETAPA C.9 (Anúncios e Destaques por Créditos)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Saldo de créditos e destaque ativo em providers
ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS ad_credits_balance int NOT NULL DEFAULT 0 CHECK (ad_credits_balance >= 0),
  ADD COLUMN IF NOT EXISTS is_featured_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_providers_featured
  ON public.providers(is_featured_until DESC);

-- 2. Pacotes de créditos configuráveis no Admin
CREATE TABLE IF NOT EXISTS public.ad_credit_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  credits int NOT NULL CHECK (credits > 0),
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed inicial idempotente de pacotes
INSERT INTO public.ad_credit_packages (name, credits, price, description, is_active, sort_order)
SELECT 'Pacote Inicial', 50, 49.90, 'Ideal para testar destaques na busca e na loja.', true, 1
WHERE NOT EXISTS (SELECT 1 FROM public.ad_credit_packages WHERE name = 'Pacote Inicial');

INSERT INTO public.ad_credit_packages (name, credits, price, description, is_active, sort_order)
SELECT 'Pacote Crescimento', 150, 129.90, 'Melhor custo-benefício para impulsionar sua marca por semanas.', true, 2
WHERE NOT EXISTS (SELECT 1 FROM public.ad_credit_packages WHERE name = 'Pacote Crescimento');

INSERT INTO public.ad_credit_packages (name, credits, price, description, is_active, sort_order)
SELECT 'Pacote Destaque Máximo', 400, 299.90, 'Máxima visibilidade na Home, Busca e Loja Pet.', true, 3
WHERE NOT EXISTS (SELECT 1 FROM public.ad_credit_packages WHERE name = 'Pacote Destaque Máximo');

-- 3. Espaços de destaque configuráveis no Admin (custo em créditos por dia)
CREATE TABLE IF NOT EXISTS public.ad_placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug IN ('home_featured', 'search_top', 'shop_featured')),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  credits_per_day int NOT NULL DEFAULT 10 CHECK (credits_per_day >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.ad_placements (slug, name, description, credits_per_day, is_active)
VALUES
  ('home_featured', 'Destaque na Home', 'Aparece na vitrine "Destaques Patrocinados" da página inicial.', 15, true),
  ('search_top', 'Topo da Busca de Serviços', 'Prioridade no topo dos resultados em /servicos com selo Destaque.', 10, true),
  ('shop_featured', 'Destaque na Loja Pet', 'Produto/loja em evidência na vitrine /loja com selo Patrocinado.', 10, true)
ON CONFLICT (slug) DO NOTHING;

-- 4. Campanhas de destaque criadas por profissionais/empresas
CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  placement_slug text NOT NULL REFERENCES public.ad_placements(slug) ON DELETE RESTRICT,
  target_type text NOT NULL DEFAULT 'provider' CHECK (target_type IN ('provider', 'product')),
  target_id uuid,
  title text NOT NULL DEFAULT '',
  days int NOT NULL CHECK (days > 0),
  credits_spent int NOT NULL CHECK (credits_spent >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'cancelled')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_active
  ON public.ad_campaigns(placement_slug, status, ends_at DESC);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_provider
  ON public.ad_campaigns(provider_id, created_at DESC);

-- 5. Extrato de créditos de anúncios
CREATE TABLE IF NOT EXISTS public.ad_credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES public.ad_campaigns(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('purchase', 'spend', 'admin_adjustment')),
  credits_delta int NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ad_credit_tx_provider
  ON public.ad_credit_transactions(provider_id, created_at DESC);

-- 6. RLS
ALTER TABLE public.ad_credit_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_credit_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ad_packages_select" ON public.ad_credit_packages;
CREATE POLICY "ad_packages_select" ON public.ad_credit_packages FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "ad_packages_admin" ON public.ad_credit_packages;
CREATE POLICY "ad_packages_admin" ON public.ad_credit_packages FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ad_placements_select" ON public.ad_placements;
CREATE POLICY "ad_placements_select" ON public.ad_placements FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "ad_placements_admin" ON public.ad_placements;
CREATE POLICY "ad_placements_admin" ON public.ad_placements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ad_campaigns_select_public_or_owner" ON public.ad_campaigns;
CREATE POLICY "ad_campaigns_select_public_or_owner" ON public.ad_campaigns FOR SELECT
  USING (
    (status = 'active' AND ends_at >= now())
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = ad_campaigns.provider_id AND pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ad_campaigns_manage_owner_or_admin" ON public.ad_campaigns;
CREATE POLICY "ad_campaigns_manage_owner_or_admin" ON public.ad_campaigns FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = ad_campaigns.provider_id AND pr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = ad_campaigns.provider_id AND pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ad_credit_tx_select_owner_or_admin" ON public.ad_credit_transactions;
CREATE POLICY "ad_credit_tx_select_owner_or_admin" ON public.ad_credit_transactions FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.providers pr
      WHERE pr.id = ad_credit_transactions.provider_id AND pr.user_id = auth.uid()
    )
  );

-- 7. GRANTS e RELOAD SCHEMA
GRANT SELECT ON public.ad_credit_packages, public.ad_placements, public.ad_campaigns TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_credit_packages, public.ad_placements, public.ad_campaigns, public.ad_credit_transactions TO authenticated;
GRANT ALL PRIVILEGES ON public.ad_credit_packages, public.ad_placements, public.ad_campaigns, public.ad_credit_transactions TO service_role;

NOTIFY pgrst, 'reload schema';

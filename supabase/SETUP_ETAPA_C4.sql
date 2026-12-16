-- ============================================================================
-- AXPET — SETUP ETAPA C.4 (Programa de Parceiros "Exército AXPet" — Parte 1)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Regras configuráveis do Programa de Parceiros no Admin
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS partner_licenciado_direct_percent numeric(5,2) NOT NULL DEFAULT 3.00,
  ADD COLUMN IF NOT EXISTS partner_seller_percent numeric(5,2) NOT NULL DEFAULT 2.00,
  ADD COLUMN IF NOT EXISTS partner_network_l1_percent numeric(5,2) NOT NULL DEFAULT 1.00,
  ADD COLUMN IF NOT EXISTS partner_network_l2_percent numeric(5,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS partner_network_l3_percent numeric(5,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS partner_commission_release_days int NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS partner_inactive_forfeits_commission boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS partner_cookie_days int NOT NULL DEFAULT 30;

-- 2. Planos de Parceiros (Embaixador, Afiliado e Licenciado)
CREATE TABLE IF NOT EXISTS public.partner_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_type text NOT NULL CHECK (partner_type IN ('embaixador', 'afiliado', 'licenciado')),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  join_fee numeric(10,2) NOT NULL DEFAULT 0,
  monthly_fee numeric(10,2) NOT NULL DEFAULT 0,
  benefits text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partner_plans_type_active
  ON public.partner_plans(partner_type, is_active, sort_order);

-- Seed inicial idempotente (valores R$ 0,00 para o Admin ajustar depois)
INSERT INTO public.partner_plans (partner_type, name, description, join_fee, monthly_fee, benefits, is_active, sort_order)
SELECT 'embaixador', 'Plano Embaixador AXPet', 'Para influenciadores, criadores de conteúdo e apaixonados por pets que divulgam a AXPet.', 0, 0,
       E'Link exclusivo de indicação\nCupom personalizado para seguidores\nComissão sobre vendas indicadas\nMateriais oficiais de divulgação', true, 1
WHERE NOT EXISTS (SELECT 1 FROM public.partner_plans WHERE partner_type = 'embaixador');

INSERT INTO public.partner_plans (partner_type, name, description, join_fee, monthly_fee, benefits, is_active, sort_order)
SELECT 'afiliado', 'Plano Afiliado AXPet', 'Para quem quer divulgar serviços e produtos do ecossistema AXPet e ganhar comissão por venda.', 0, 0,
       E'Link exclusivo de rastreamento\nCupom personalizado de indicação\nComissão automática nas vendas atribuídas\nPainel de extrato e desempenho', true, 2
WHERE NOT EXISTS (SELECT 1 FROM public.partner_plans WHERE partner_type = 'afiliado');

INSERT INTO public.partner_plans (partner_type, name, description, join_fee, monthly_fee, benefits, is_active, sort_order)
SELECT 'licenciado', 'Plano Licenciado AXPet', 'Representação regional AXPet com maior comissão direta e formação de rede de parceiros em até 3 níveis.', 0, 0,
       E'Comissão diferenciada em vendas diretas\nGanhos sobre a rede de Embaixadores, Afiliados e Licenciados (até 3 níveis)\nPainel completo com árvore da rede e extratos\nSuporte e materiais comerciais oficiais', true, 3
WHERE NOT EXISTS (SELECT 1 FROM public.partner_plans WHERE partner_type = 'licenciado');

-- 3. Cadastro de Parceiros
CREATE TABLE IF NOT EXISTS public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  partner_type text NOT NULL CHECK (partner_type IN ('embaixador', 'afiliado', 'licenciado')),
  plan_id uuid REFERENCES public.partner_plans(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending_approval' CHECK (status IN (
    'pending_payment',
    'pending_approval',
    'active',
    'inactive',
    'rejected'
  )),
  referral_code text NOT NULL UNIQUE,
  coupon_code text NOT NULL UNIQUE,
  sponsor_partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL,
  document_number text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  pix_key text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  accepted_terms_at timestamptz NOT NULL DEFAULT now(),
  rejection_reason text,
  asaas_subscription_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partners_status ON public.partners(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partners_sponsor ON public.partners(sponsor_partner_id);
CREATE INDEX IF NOT EXISTS idx_partners_city_type ON public.partners(partner_type, lower(city), upper(state));
CREATE INDEX IF NOT EXISTS idx_partners_referral_code ON public.partners(upper(referral_code));
CREATE INDEX IF NOT EXISTS idx_partners_coupon_code ON public.partners(upper(coupon_code));

-- 4. Comissões de Parceiros (preparada para o motor MMN da Etapa C.5)
CREATE TABLE IF NOT EXISTS public.partner_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_split_id uuid REFERENCES public.sale_splits(id) ON DELETE CASCADE,
  partner_id uuid NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  level int NOT NULL DEFAULT 0 CHECK (level IN (0, 1, 2, 3)),
  percent numeric(5,2) NOT NULL DEFAULT 0,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'available', 'paid', 'reversed')),
  release_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  payout_receipt_url text,
  payout_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partner_commissions_partner ON public.partner_commissions(partner_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_commissions_split ON public.partner_commissions(sale_split_id);

-- 5. Materiais de divulgação para Parceiros
CREATE TABLE IF NOT EXISTS public.partner_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_type text NOT NULL DEFAULT 'all' CHECK (partner_type IN ('all', 'embaixador', 'afiliado', 'licenciado')),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  url text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partner_materials_type ON public.partner_materials(partner_type, is_active);

-- 6. RLS (Segurança em nível de linha)
ALTER TABLE public.partner_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_materials ENABLE ROW LEVEL SECURITY;

-- partner_plans: todos podem ler planos ativos; Admin gerencia tudo
DROP POLICY IF EXISTS "partner_plans_select_public" ON public.partner_plans;
CREATE POLICY "partner_plans_select_public" ON public.partner_plans FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "partner_plans_admin_all" ON public.partner_plans;
CREATE POLICY "partner_plans_admin_all" ON public.partner_plans FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partners: próprio usuário lê/atualiza dados básicos ou cria inscrição; Admin gerencia tudo
DROP POLICY IF EXISTS "partners_select_own_or_admin" ON public.partners;
CREATE POLICY "partners_select_own_or_admin" ON public.partners FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "partners_insert_own" ON public.partners;
CREATE POLICY "partners_insert_own" ON public.partners FOR INSERT
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "partners_update_own_or_admin" ON public.partners;
CREATE POLICY "partners_update_own_or_admin" ON public.partners FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "partners_delete_admin" ON public.partners;
CREATE POLICY "partners_delete_admin" ON public.partners FOR DELETE
  USING (public.is_admin());

-- partner_commissions: próprio parceiro lê suas comissões; Admin gerencia tudo
DROP POLICY IF EXISTS "partner_commissions_select_own_or_admin" ON public.partner_commissions;
CREATE POLICY "partner_commissions_select_own_or_admin" ON public.partner_commissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.partners p
      WHERE p.id = partner_commissions.partner_id AND p.user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "partner_commissions_admin_all" ON public.partner_commissions;
CREATE POLICY "partner_commissions_admin_all" ON public.partner_commissions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partner_materials: parceiros ativos leem materiais ativos do seu tipo (ou 'all'); Admin gerencia tudo
DROP POLICY IF EXISTS "partner_materials_select_active_partner" ON public.partner_materials;
CREATE POLICY "partner_materials_select_active_partner" ON public.partner_materials FOR SELECT
  USING (
    public.is_admin()
    OR (
      is_active = true
      AND EXISTS (
        SELECT 1 FROM public.partners p
        WHERE p.user_id = auth.uid()
          AND p.status = 'active'
          AND (partner_materials.partner_type = 'all' OR partner_materials.partner_type = p.partner_type)
      )
    )
  );

DROP POLICY IF EXISTS "partner_materials_admin_all" ON public.partner_materials;
CREATE POLICY "partner_materials_admin_all" ON public.partner_materials FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. GRANTS e RELOAD SCHEMA
GRANT SELECT ON public.partner_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partner_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partners TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partner_commissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partner_materials TO authenticated;
GRANT ALL PRIVILEGES ON public.partner_plans, public.partners, public.partner_commissions, public.partner_materials TO service_role;

NOTIFY pgrst, 'reload schema';

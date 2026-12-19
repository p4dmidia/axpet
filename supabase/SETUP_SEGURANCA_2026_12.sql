-- ============================================================================
-- AXPET — AUDITORIA DE SEGURANÇA (2026-12)
-- Script 100% idempotente (pode ser executado mais de uma vez sem erro).
-- Para desfazer exatamente como estava antes, rode: ROLLBACK_SEGURANCA_2026_12.sql
-- ============================================================================

-- ============================================================================
-- ETAPA 2 — FECHAR VAZAMENTO DE DADOS PESSOAIS (profiles, providers, caramelo_kb)
-- ============================================================================

-- 2.1. public.profiles: remove leitura pública de email e phone (e flags sensíveis)
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (
  id,
  full_name,
  avatar_url,
  is_tutor,
  is_provider,
  created_at
) ON public.profiles TO anon, authenticated;
GRANT ALL ON public.profiles TO service_role;

-- 2.2. public.providers: remove leitura pública de document_number, phone,
-- asaas_wallet_id, ad_credits_balance, rejection_reason e dados internos de CNPJ/CNAE
REVOKE SELECT ON public.providers FROM anon, authenticated;
GRANT SELECT (
  id,
  user_id,
  type,
  business_name,
  slug,
  document_type,
  description,
  logo_url,
  cover_url,
  gallery_urls,
  whatsapp,
  address_zip,
  address_street,
  address_number,
  address_complement,
  address_neighborhood,
  address_city,
  address_state,
  latitude,
  longitude,
  serves_at_home,
  offers_local_delivery,
  local_delivery_fee,
  free_shipping_min_order,
  offers_express_delivery,
  express_delivery_fee,
  offers_pickup,
  approval_status,
  rating_avg,
  rating_count,
  loyalty_mode,
  cashback_percent,
  points_per_brl,
  club_discount_percent,
  is_featured_until,
  created_at,
  updated_at
) ON public.providers TO anon, authenticated;
GRANT ALL ON public.providers TO service_role;

-- 2.3. public.caramelo_knowledge_docs: leitura apenas para Admin (e service_role)
DROP POLICY IF EXISTS "caramelo_kb_select_active_or_admin" ON public.caramelo_knowledge_docs;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ETAPA 3 — BLOQUEAR COLUNAS SENSÍVEIS VIA TRIGGERS E POLÍTICAS RLS
-- Todos os triggers liberam service_role, postgres, supabase_admin e public.is_admin()
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_security_bypass()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
AS $$
BEGIN
  IF auth.role() = 'service_role'
     OR current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR public.is_admin() THEN
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

-- 3.1. profiles: protege is_admin, is_blocked, is_provider, email
CREATE OR REPLACE FUNCTION public.guard_profiles_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin
     OR NEW.is_blocked IS DISTINCT FROM OLD.is_blocked
     OR NEW.is_provider IS DISTINCT FROM OLD.is_provider
     OR NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Sem permissão para alterar colunas protegidas em profiles.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profiles_update ON public.profiles;
CREATE TRIGGER trg_guard_profiles_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profiles_update();

-- 3.2. providers: protege approval_status, rejection_reason, rating_avg, rating_count,
-- ad_credits_balance, user_id, e document_number/type após aprovação
CREATE OR REPLACE FUNCTION public.guard_providers_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.rating_avg IS DISTINCT FROM OLD.rating_avg
     OR NEW.rating_count IS DISTINCT FROM OLD.rating_count
     OR NEW.ad_credits_balance IS DISTINCT FROM OLD.ad_credits_balance
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Sem permissão para alterar colunas protegidas em providers.';
  END IF;

  IF OLD.approval_status = 'approved' AND (
     NEW.document_number IS DISTINCT FROM OLD.document_number
     OR NEW.type IS DISTINCT FROM OLD.type
  ) THEN
    RAISE EXCEPTION 'Documento e tipo não podem ser alterados após a aprovação.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_providers_update ON public.providers;
CREATE TRIGGER trg_guard_providers_update
  BEFORE UPDATE ON public.providers
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_providers_update();

-- 3.3. orders: protege valores financeiros, payment_status e chaves estrangeiras
CREATE OR REPLACE FUNCTION public.guard_orders_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  is_provider_owner boolean;
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status
     OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
     OR NEW.delivery_fee IS DISTINCT FROM OLD.delivery_fee
     OR NEW.total_amount IS DISTINCT FROM OLD.total_amount
     OR NEW.commission_amount IS DISTINCT FROM OLD.commission_amount
     OR NEW.provider_amount IS DISTINCT FROM OLD.provider_amount
     OR NEW.tutor_id IS DISTINCT FROM OLD.tutor_id
     OR NEW.provider_id IS DISTINCT FROM OLD.provider_id
     OR NEW.checkout_group_id IS DISTINCT FROM OLD.checkout_group_id THEN
    RAISE EXCEPTION 'Sem permissão para alterar valores ou payment_status em orders.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.providers pr
    WHERE pr.id = OLD.provider_id AND pr.user_id = auth.uid()
  ) INTO is_provider_owner;

  IF NOT is_provider_owner THEN
    -- Tutor só pode cancelar o próprio pedido
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled' THEN
      RAISE EXCEPTION 'Tutor só pode alterar o status do pedido para cancelado.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_orders_update ON public.orders;
CREATE TRIGGER trg_guard_orders_update
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_orders_update();

-- 3.4. appointments: protege payment_status, preços/comissões, tutor_id e provider_id
CREATE OR REPLACE FUNCTION public.guard_appointments_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  is_provider_owner boolean;
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status
     OR NEW.price_total IS DISTINCT FROM OLD.price_total
     OR NEW.commission_percent IS DISTINCT FROM OLD.commission_percent
     OR NEW.commission_amount IS DISTINCT FROM OLD.commission_amount
     OR NEW.provider_amount IS DISTINCT FROM OLD.provider_amount
     OR NEW.tutor_id IS DISTINCT FROM OLD.tutor_id
     OR NEW.provider_id IS DISTINCT FROM OLD.provider_id THEN
    RAISE EXCEPTION 'Sem permissão para alterar valores ou payment_status em appointments.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.providers pr
    WHERE pr.id = OLD.provider_id AND pr.user_id = auth.uid()
  ) INTO is_provider_owner;

  IF NOT is_provider_owner THEN
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled' THEN
      RAISE EXCEPTION 'Tutor só pode alterar o status do agendamento para cancelado.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_appointments_update ON public.appointments;
CREATE TRIGGER trg_guard_appointments_update
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_appointments_update();

-- 3.5. payments: remove UPDATE do pagador; força status = 'pending' no INSERT de cliente
DROP POLICY IF EXISTS "payments_update_parties" ON public.payments;

CREATE OR REPLACE FUNCTION public.guard_payments_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;
  NEW.status := 'pending';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_payments_insert ON public.payments;
CREATE TRIGGER trg_guard_payments_insert
  BEFORE INSERT ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_payments_insert();

-- 3.6. club_memberships: cliente não pode criar ou ativar status 'active'
CREATE OR REPLACE FUNCTION public.guard_club_memberships_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending_payment' OR NEW.started_at IS NOT NULL OR NEW.expires_at IS NOT NULL THEN
      RAISE EXCEPTION 'Assinatura do Clube só pode ser ativada pelo servidor após pagamento.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.started_at IS DISTINCT FROM OLD.started_at
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
    RAISE EXCEPTION 'Sem permissão para alterar status ou vigência do Clube.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_club_memberships_write ON public.club_memberships;
CREATE TRIGGER trg_guard_club_memberships_write
  BEFORE INSERT OR UPDATE ON public.club_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_club_memberships_write();

-- 3.7. event_tickets: INSERT só 'pending_payment'; UPDATE bloqueia valores e token
CREATE OR REPLACE FUNCTION public.guard_event_tickets_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending_payment' THEN
      RAISE EXCEPTION 'Ingressos só podem ser validados pelo servidor.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.qr_code_token IS DISTINCT FROM OLD.qr_code_token
     OR NEW.ticket_price IS DISTINCT FROM OLD.ticket_price
     OR NEW.platform_fee IS DISTINCT FROM OLD.platform_fee
     OR NEW.buyer_total IS DISTINCT FROM OLD.buyer_total
     OR NEW.promoter_net IS DISTINCT FROM OLD.promoter_net
     OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
     OR NEW.event_id IS DISTINCT FROM OLD.event_id
     OR NEW.lot_id IS DISTINCT FROM OLD.lot_id THEN
    RAISE EXCEPTION 'Sem permissão para alterar dados protegidos do ingresso.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_event_tickets_write ON public.event_tickets;
CREATE TRIGGER trg_guard_event_tickets_write
  BEFORE INSERT OR UPDATE ON public.event_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_event_tickets_write();

-- 3.8. product_subscriptions: protege discount_percent, preços e IDs
CREATE OR REPLACE FUNCTION public.guard_product_subscriptions_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF NEW.discount_percent IS DISTINCT FROM OLD.discount_percent
     OR NEW.unit_price IS DISTINCT FROM OLD.unit_price
     OR NEW.final_price IS DISTINCT FROM OLD.final_price
     OR NEW.product_id IS DISTINCT FROM OLD.product_id
     OR NEW.provider_id IS DISTINCT FROM OLD.provider_id
     OR NEW.tutor_id IS DISTINCT FROM OLD.tutor_id THEN
    RAISE EXCEPTION 'Sem permissão para alterar preço, desconto ou vínculos da assinatura.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_product_subscriptions_update ON public.product_subscriptions;
CREATE TRIGGER trg_guard_product_subscriptions_update
  BEFORE UPDATE ON public.product_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_product_subscriptions_update();

-- 3.9. partners: protege status, nível, códigos, sponsor e aprovação
CREATE OR REPLACE FUNCTION public.guard_partners_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  IF public.is_security_bypass() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('pending_approval', 'pending_payment') THEN
      RAISE EXCEPTION 'Novo parceiro deve iniciar pendente de aprovação/pagamento.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.partner_type IS DISTINCT FROM OLD.partner_type
     OR NEW.plan_id IS DISTINCT FROM OLD.plan_id
     OR NEW.referral_code IS DISTINCT FROM OLD.referral_code
     OR NEW.coupon_code IS DISTINCT FROM OLD.coupon_code
     OR NEW.sponsor_partner_id IS DISTINCT FROM OLD.sponsor_partner_id
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.asaas_subscription_id IS DISTINCT FROM OLD.asaas_subscription_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Sem permissão para alterar status, tipo, códigos ou aprovação de parceiro.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_partners_write ON public.partners;
CREATE TRIGGER trg_guard_partners_write
  BEFORE INSERT OR UPDATE ON public.partners
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_partners_write();

-- 3.10. sale_splits: remove INSERT de usuário comum (só servidor/service_role grava)
DROP POLICY IF EXISTS "sale_splits_insert_auth" ON public.sale_splits;

-- 3.11. notifications: INSERT apenas para o próprio usuário (ou Admin); outras pessoas só via servidor
DROP POLICY IF EXISTS "notifications_insert_auth" ON public.notifications;
DROP POLICY IF EXISTS "notifications_insert_own_or_admin" ON public.notifications;
CREATE POLICY "notifications_insert_own_or_admin"
  ON public.notifications
  FOR INSERT
  WITH CHECK ((user_id = auth.uid()) OR public.is_admin());

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ETAPA 4 — IDEMPOTÊNCIA DE WEBHOOKS DE PAGAMENTO
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  gateway_payment_id text NOT NULL,
  event_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_webhook_events_admin_only" ON public.payment_webhook_events;
CREATE POLICY "payment_webhook_events_admin_only"
  ON public.payment_webhook_events
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT ALL ON public.payment_webhook_events TO service_role;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ETAPA 5 — RATE LIMITING POR IP / USUÁRIO E DEDUPE DE ANÚNCIOS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  bucket text PRIMARY KEY,
  hits int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.api_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_bucket text,
  p_max_hits int,
  p_window_seconds int
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_hits int;
  v_start timestamptz;
BEGIN
  INSERT INTO public.api_rate_limits (bucket, hits, window_start)
  VALUES (p_bucket, 1, now())
  ON CONFLICT (bucket) DO UPDATE
    SET hits = CASE
          WHEN public.api_rate_limits.window_start + make_interval(secs => p_window_seconds) <= now()
            THEN 1
          ELSE public.api_rate_limits.hits + 1
        END,
        window_start = CASE
          WHEN public.api_rate_limits.window_start + make_interval(secs => p_window_seconds) <= now()
            THEN now()
          ELSE public.api_rate_limits.window_start
        END
  RETURNING hits, window_start INTO v_hits, v_start;

  RETURN v_hits <= p_max_hits;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, int, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, int, int) TO service_role;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ETAPA 7 — GARANTIA DO TOUR DO ADMIN EM user_tour_progress
-- ============================================================================
ALTER TABLE public.user_tour_progress
  DROP CONSTRAINT IF EXISTS user_tour_progress_tour_key_check;

ALTER TABLE public.user_tour_progress
  ADD CONSTRAINT user_tour_progress_tour_key_check
  CHECK (tour_key IN ('tutor', 'provider', 'company', 'admin'));

ALTER TABLE public.user_tour_progress
  ADD COLUMN IF NOT EXISTS last_step_index integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_paused boolean NOT NULL DEFAULT false;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ETAPA 8 (COMPLEMENTO) — REMOVER INSERT DIRETO DE CLIENTE EM product_subscriptions
-- A criação de assinatura já é feita exclusivamente no servidor (/api/subscriptions/create)
-- ============================================================================
DROP POLICY IF EXISTS "product_subs_insert_tutor" ON public.product_subscriptions;

NOTIFY pgrst, 'reload schema';

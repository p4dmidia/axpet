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

-- ============================================================================
-- ROLLBACK ETAPA 3
-- ============================================================================
DROP TRIGGER IF EXISTS trg_guard_profiles_update ON public.profiles;
DROP TRIGGER IF EXISTS trg_guard_providers_update ON public.providers;
DROP TRIGGER IF EXISTS trg_guard_orders_update ON public.orders;
DROP TRIGGER IF EXISTS trg_guard_appointments_update ON public.appointments;
DROP TRIGGER IF EXISTS trg_guard_payments_insert ON public.payments;
DROP TRIGGER IF EXISTS trg_guard_club_memberships_write ON public.club_memberships;
DROP TRIGGER IF EXISTS trg_guard_event_tickets_write ON public.event_tickets;
DROP TRIGGER IF EXISTS trg_guard_product_subscriptions_update ON public.product_subscriptions;
DROP TRIGGER IF EXISTS trg_guard_partners_write ON public.partners;

DROP FUNCTION IF EXISTS public.guard_profiles_update();
DROP FUNCTION IF EXISTS public.guard_providers_update();
DROP FUNCTION IF EXISTS public.guard_orders_update();
DROP FUNCTION IF EXISTS public.guard_appointments_update();
DROP FUNCTION IF EXISTS public.guard_payments_insert();
DROP FUNCTION IF EXISTS public.guard_club_memberships_write();
DROP FUNCTION IF EXISTS public.guard_event_tickets_write();
DROP FUNCTION IF EXISTS public.guard_product_subscriptions_update();
DROP FUNCTION IF EXISTS public.guard_partners_write();
DROP FUNCTION IF EXISTS public.is_security_bypass();

DROP POLICY IF EXISTS "payments_update_parties" ON public.payments;
CREATE POLICY "payments_update_parties"
  ON public.payments
  FOR UPDATE
  USING ((payer_id = auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "sale_splits_insert_auth" ON public.sale_splits;
CREATE POLICY "sale_splits_insert_auth"
  ON public.sale_splits
  FOR INSERT
  WITH CHECK ((auth.uid() IS NOT NULL) OR public.is_admin());

DROP POLICY IF EXISTS "notifications_insert_own_or_admin" ON public.notifications;
DROP POLICY IF EXISTS "notifications_insert_auth" ON public.notifications;
CREATE POLICY "notifications_insert_auth"
  ON public.notifications
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ROLLBACK ETAPA 4 (sem DROP TABLE; apenas remove policy se necessário)
-- ============================================================================
DROP POLICY IF EXISTS "payment_webhook_events_admin_only" ON public.payment_webhook_events;
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ROLLBACK ETAPA 5 (sem DROP TABLE)
-- ============================================================================
DROP FUNCTION IF EXISTS public.check_rate_limit(text, int, int);
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- ROLLBACK COMPLEMENTO ETAPA 8 (product_subs_insert_tutor)
-- ============================================================================
DROP POLICY IF EXISTS "product_subs_insert_tutor" ON public.product_subscriptions;
CREATE POLICY "product_subs_insert_tutor"
  ON public.product_subscriptions
  FOR INSERT
  WITH CHECK ((tutor_id = auth.uid()) OR public.is_admin());

NOTIFY pgrst, 'reload schema';

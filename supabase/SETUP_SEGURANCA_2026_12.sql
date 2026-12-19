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

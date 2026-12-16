-- ============================================================================
-- AXPET — SETUP ETAPA C.10 (Frete Próprio + Entrega Rápida Uber/99)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Regras de frete próprio e entrega rápida por empresa
ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS free_shipping_min_order numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS offers_express_delivery boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS express_delivery_fee numeric(10,2) NOT NULL DEFAULT 0;

-- 2. Permitir delivery_method = 'express_uber_99' nos pedidos
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_delivery_method_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_delivery_method_check
  CHECK (delivery_method IN ('pickup', 'local_delivery', 'express_uber_99'));

NOTIFY pgrst, 'reload schema';

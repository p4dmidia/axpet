-- ============================================================
-- AXPET — Integração Melhor Envio (Frete Correios / Transportadoras)
-- ============================================================

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_delivery_method_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_delivery_method_check
  CHECK (delivery_method IN ('pickup', 'local_delivery', 'express_uber_99', 'melhor_envio'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_service_name text,
  ADD COLUMN IF NOT EXISTS shipping_company text,
  ADD COLUMN IF NOT EXISTS shipping_estimated_days integer;

NOTIFY pgrst, 'reload schema';

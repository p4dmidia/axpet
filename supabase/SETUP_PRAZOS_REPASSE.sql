-- ============================================================================
-- AXPET — Prazos de Repasse por Meio de Pagamento (Proteção de Fluxo de Caixa)
-- 100% aditivo e idempotente: não quebra nenhuma versão anterior do código.
-- ============================================================================

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS payout_release_days_pix int NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS payout_release_days_boleto int NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS payout_release_days_credit_card int NOT NULL DEFAULT 35;

-- Sincroniza o prazo Pix inicial com payout_release_days já configurado (se existir)
UPDATE public.platform_settings
SET payout_release_days_pix = COALESCE(payout_release_days, 2)
WHERE id = 1;

NOTIFY pgrst, 'reload schema';

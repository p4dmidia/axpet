-- ============================================================================
-- AXPET — SETUP ETAPA C.1 (TelePet, Revista Online e Coordenadas para Geo)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Links externos configuráveis pelo Admin (TelePet e Revista Online Interativa)
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS telepet_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS revista_url text NOT NULL DEFAULT '';

-- 2. Garante coordenadas reais nos provedores de teste caso estejam nulas
UPDATE public.providers
SET latitude = -23.561414, longitude = -46.655881
WHERE slug = 'petshop-patinhas-felizes' AND (latitude IS NULL OR longitude IS NULL);

UPDATE public.providers
SET latitude = -23.567210, longitude = -46.648910
WHERE slug = 'rafael-passeador' AND (latitude IS NULL OR longitude IS NULL);

-- 3. Atualiza cache do PostgREST
NOTIFY pgrst, 'reload schema';

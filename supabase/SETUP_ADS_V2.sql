-- ============================================================================
-- AXPET — SETUP ADS V2 (Espaços Nativos Feed/Stories/Reels, Rotação e Métricas)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Evolução de ad_placements (novos espaços + vagas no carrossel + frequência)
ALTER TABLE public.ad_placements
  DROP CONSTRAINT IF EXISTS ad_placements_slug_check;

ALTER TABLE public.ad_placements
  ADD CONSTRAINT ad_placements_slug_check
  CHECK (slug IN (
    'home_banner',
    'home_featured',
    'search_top',
    'shop_featured',
    'feed_native',
    'stories_native',
    'reels_native'
  ));

ALTER TABLE public.ad_placements
  ADD COLUMN IF NOT EXISTS max_slots int NOT NULL DEFAULT 4 CHECK (max_slots >= 1),
  ADD COLUMN IF NOT EXISTS frequency_every int NOT NULL DEFAULT 7 CHECK (frequency_every >= 1);

INSERT INTO public.ad_placements (slug, name, description, credits_per_day, max_slots, frequency_every, is_active)
VALUES
  ('home_banner', 'Home — Topo / Slide Principal', 'Aparece em destaque no topo da Home em carrossel rotativo.', 20, 4, 1, true),
  ('feed_native', 'Rede Social — Feed (Para seu Pet)', 'Card patrocinado nativo inserido a cada N publicações no Feed.', 12, 4, 7, true),
  ('stories_native', 'Rede Social — Stories', 'Story patrocinado exibido entre os stories dos usuários.', 12, 4, 5, true),
  ('reels_native', 'Rede Social — Reels', 'Vídeo/card patrocinado inserido entre os Reels.', 15, 4, 6, true)
ON CONFLICT (slug) DO NOTHING;

-- 2. Evolução de ad_campaigns (segmentação, chamada e métricas reais)
ALTER TABLE public.ad_campaigns
  ADD COLUMN IF NOT EXISTS headline text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS target_city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS target_species text NOT NULL DEFAULT 'all'
    CHECK (target_species IN ('all', 'dog', 'cat', 'bird', 'other')),
  ADD COLUMN IF NOT EXISTS impressions_count int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS clicks_count int NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_rotation
  ON public.ad_campaigns(placement_slug, status, impressions_count ASC, ends_at DESC);

NOTIFY pgrst, 'reload schema';

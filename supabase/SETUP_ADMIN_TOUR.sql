-- ============================================================
-- AXPET — Tour Guiado do Administrador
-- Permite salvar progresso do tour com tour_key = 'admin'
-- ============================================================

ALTER TABLE public.user_tour_progress
  DROP CONSTRAINT IF EXISTS user_tour_progress_tour_key_check;

ALTER TABLE public.user_tour_progress
  ADD CONSTRAINT user_tour_progress_tour_key_check
  CHECK (tour_key IN ('tutor', 'provider', 'company', 'admin'));

NOTIFY pgrst, 'reload schema';

-- ============================================================
-- AXPET — Tour Guiado V2 (Pausar/Retomar persistente + Admin)
-- ============================================================

ALTER TABLE public.user_tour_progress
  DROP CONSTRAINT IF EXISTS user_tour_progress_tour_key_check;

ALTER TABLE public.user_tour_progress
  ADD CONSTRAINT user_tour_progress_tour_key_check
  CHECK (tour_key IN ('tutor', 'provider', 'company', 'admin'));

ALTER TABLE public.user_tour_progress
  ADD COLUMN IF NOT EXISTS last_step_index integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_paused boolean NOT NULL DEFAULT false;

NOTIFY pgrst, 'reload schema';

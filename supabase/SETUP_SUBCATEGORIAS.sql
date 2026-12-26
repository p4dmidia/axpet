-- ============================================================================
-- AXPET — Suporte a Subcategorias em public.categories
-- 100% aditivo e idempotente.
-- ============================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_categories_parent
  ON public.categories(parent_id);

NOTIFY pgrst, 'reload schema';

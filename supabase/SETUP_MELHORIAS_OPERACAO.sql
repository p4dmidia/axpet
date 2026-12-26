-- ============================================================================
-- AXPET — Melhorias Operacionais (CPF no Checkout Asaas, Porte no Serviço, Subcategorias)
-- 100% aditivo e idempotente.
-- ============================================================================

-- 1. CPF/CNPJ do comprador em profiles (para cobranças Asaas Produção)
-- (Coluna já fica protegida contra leitura pública pelo GRANT de colunas da Etapa 2)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS document_number text;

-- 2. Porte aceito no serviço (all = todos os portes)
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS pet_size text NOT NULL DEFAULT 'all';

ALTER TABLE public.services
  DROP CONSTRAINT IF EXISTS services_pet_size_check;

ALTER TABLE public.services
  ADD CONSTRAINT services_pet_size_check
  CHECK (pet_size IN ('all', 'small', 'medium', 'large', 'giant'));

-- 3. Subcategorias (idempotente caso SETUP_SUBCATEGORIAS.sql ainda não tenha sido rodado)
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_categories_parent
  ON public.categories(parent_id);

NOTIFY pgrst, 'reload schema';

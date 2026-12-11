-- ============================================================================
-- AXPET — SETUP DE AJUSTES FASE 2 (Etapas 14 e 17)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PROVIDERS: campos de validação CNPJ, CNAE e Cartão CNPJ (Etapa 14)
-- ----------------------------------------------------------------------------
ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS cnpj_card_path text,
  ADD COLUMN IF NOT EXISTS cnae_primary text,
  ADD COLUMN IF NOT EXISTS cnae_primary_desc text,
  ADD COLUMN IF NOT EXISTS cnae_secondary jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cnae_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cnpj_status text;

-- ----------------------------------------------------------------------------
-- 2. PLATFORM SETTINGS: CNAEs Pet permitidos configuráveis pelo Admin (0 = sem trava)
-- ----------------------------------------------------------------------------
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS allowed_pet_cnaes text NOT NULL DEFAULT '7500100,9609208,9609207,4789004,4618499,4649499,4771704,1066000,8599699';

-- ----------------------------------------------------------------------------
-- 3. PETS: informações relevantes para especialistas (Etapa 17)
-- ----------------------------------------------------------------------------
ALTER TABLE public.pets
  ADD COLUMN IF NOT EXISTS health_notes text NOT NULL DEFAULT '';

-- ----------------------------------------------------------------------------
-- 4. PET_HEALTH_RECORDS: vermífugo, remédios, procedimentos, exames e autoria (Etapa 17)
-- ----------------------------------------------------------------------------
ALTER TABLE public.pet_health_records
  DROP CONSTRAINT IF EXISTS pet_health_records_record_type_check;

ALTER TABLE public.pet_health_records
  ADD CONSTRAINT pet_health_records_record_type_check
  CHECK (record_type IN ('vaccine', 'dewormer', 'medication', 'procedure', 'exam', 'weight', 'allergy', 'note'));

ALTER TABLE public.pet_health_records
  ADD COLUMN IF NOT EXISTS added_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS added_by_provider_id uuid REFERENCES public.providers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL;

-- Atualiza políticas RLS de pet_health_records:
-- Tutor vê/gerencia tudo do seu pet; Profissional com agendamento confirmed/completed
-- pode visualizar (quando autorizado) e INSERIR novos registros (remédios/procedimentos/exames)
DROP POLICY IF EXISTS "health_records_select" ON public.pet_health_records;
CREATE POLICY "health_records_select" ON public.pet_health_records FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.appointments a
      JOIN public.providers pr ON pr.id = a.provider_id
      WHERE a.pet_id = pet_health_records.pet_id
        AND a.share_health_card = true
        AND a.status IN ('pending_confirmation', 'confirmed', 'completed')
        AND pr.user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "health_records_insert_provider" ON public.pet_health_records;
CREATE POLICY "health_records_insert_provider" ON public.pet_health_records FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid())
    OR (
      added_by_user_id = auth.uid()
      AND added_by_provider_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.appointments a
        JOIN public.providers pr ON pr.id = a.provider_id
        WHERE a.pet_id = pet_health_records.pet_id
          AND pr.id = pet_health_records.added_by_provider_id
          AND pr.user_id = auth.uid()
          AND a.status IN ('confirmed', 'completed')
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 5. STORAGE BUCKETS PRIVADOS: provider-docs (Cartão CNPJ) e pet-docs (Exames)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('provider-docs', 'provider-docs', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('pet-docs', 'pet-docs', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "provider_docs_upload_own" ON storage.objects;
CREATE POLICY "provider_docs_upload_own" ON storage.objects
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND bucket_id = 'provider-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "provider_docs_read_own_or_admin" ON storage.objects;
CREATE POLICY "provider_docs_read_own_or_admin" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'provider-docs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "pet_docs_upload_own" ON storage.objects;
CREATE POLICY "pet_docs_upload_own" ON storage.objects
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND bucket_id = 'pet-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "pet_docs_read_auth" ON storage.objects;
CREATE POLICY "pet_docs_read_auth" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'pet-docs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- ----------------------------------------------------------------------------
-- 6. GRANTS e RELOAD SCHEMA
-- ----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
NOTIFY pgrst, 'reload schema';

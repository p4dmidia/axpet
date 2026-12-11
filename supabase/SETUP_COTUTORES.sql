-- ============================================================================
-- AXPET — SETUP CO-TUTORES DO PET (Etapa 19)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PLATFORM SETTINGS: limite configurável de co-tutores por pet (0 = ilimitado)
-- ----------------------------------------------------------------------------
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS max_pet_cotutors int NOT NULL DEFAULT 3;

-- ----------------------------------------------------------------------------
-- 2. TABELA PET_TUTORS (co-tutores / segundos pais do pet)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pet_tutors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invited_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (pet_id, tutor_id)
);

CREATE INDEX IF NOT EXISTS idx_pet_tutors_tutor
  ON public.pet_tutors(tutor_id, status);
CREATE INDEX IF NOT EXISTS idx_pet_tutors_pet
  ON public.pet_tutors(pet_id, status);

-- ----------------------------------------------------------------------------
-- 3. FUNÇÃO AUXILIAR: verifica se o usuário é Tutor Principal ou Co-tutor aceito
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_pet_guardian(p_pet_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.pets
    WHERE id = p_pet_id AND tutor_id = p_user_id
  )
  OR EXISTS (
    SELECT 1 FROM public.pet_tutors
    WHERE pet_id = p_pet_id
      AND tutor_id = p_user_id
      AND status = 'accepted'
  );
$$;

-- ----------------------------------------------------------------------------
-- 4. RLS PARA PET_TUTORS
-- ----------------------------------------------------------------------------
ALTER TABLE public.pet_tutors ENABLE ROW LEVEL SECURITY;

-- Público pode ver co-tutores aceitos (para exibir "Tutores: X e Y" em /pet/[id]);
-- Tutor principal e convidado veem também convites pendentes/recusados.
DROP POLICY IF EXISTS "pet_tutors_select" ON public.pet_tutors;
CREATE POLICY "pet_tutors_select" ON public.pet_tutors FOR SELECT
  USING (
    status = 'accepted'
    OR tutor_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid())
    OR public.is_admin()
  );

-- Somente o Tutor Principal pode convidar co-tutores
DROP POLICY IF EXISTS "pet_tutors_insert_owner" ON public.pet_tutors;
CREATE POLICY "pet_tutors_insert_owner" ON public.pet_tutors FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid())
    OR public.is_admin()
  );

-- O convidado pode aceitar ou recusar seu próprio convite
DROP POLICY IF EXISTS "pet_tutors_update_invited" ON public.pet_tutors;
CREATE POLICY "pet_tutors_update_invited" ON public.pet_tutors FOR UPDATE
  USING (tutor_id = auth.uid() OR public.is_admin())
  WITH CHECK (tutor_id = auth.uid() OR public.is_admin());

-- Tutor principal pode remover co-tutor; co-tutor pode sair voluntariamente
DROP POLICY IF EXISTS "pet_tutors_delete_parties" ON public.pet_tutors;
CREATE POLICY "pet_tutors_delete_parties" ON public.pet_tutors FOR DELETE
  USING (
    tutor_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid())
    OR public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 5. ATUALIZAR RLS DE PETS E PET_HEALTH_RECORDS PARA RECONHECER CO-TUTORES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "pets_manage_own" ON public.pets;

DROP POLICY IF EXISTS "pets_insert_own" ON public.pets;
CREATE POLICY "pets_insert_own" ON public.pets FOR INSERT
  WITH CHECK (tutor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "pets_update_guardian" ON public.pets;
CREATE POLICY "pets_update_guardian" ON public.pets FOR UPDATE
  USING (public.is_pet_guardian(id, auth.uid()) OR public.is_admin())
  WITH CHECK (public.is_pet_guardian(id, auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "pets_delete_owner" ON public.pets;
CREATE POLICY "pets_delete_owner" ON public.pets FOR DELETE
  USING (tutor_id = auth.uid() OR public.is_admin());

-- Carteirinha / Prontuário de saúde: ambos os tutores gerenciam; profissional só insere
DROP POLICY IF EXISTS "health_records_manage_own" ON public.pet_health_records;

DROP POLICY IF EXISTS "health_records_select" ON public.pet_health_records;
CREATE POLICY "health_records_select" ON public.pet_health_records FOR SELECT
  USING (
    public.is_pet_guardian(pet_id, auth.uid())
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
    public.is_pet_guardian(pet_id, auth.uid())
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
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "health_records_update_guardian" ON public.pet_health_records;
CREATE POLICY "health_records_update_guardian" ON public.pet_health_records FOR UPDATE
  USING (public.is_pet_guardian(pet_id, auth.uid()) OR public.is_admin())
  WITH CHECK (public.is_pet_guardian(pet_id, auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "health_records_delete_guardian" ON public.pet_health_records;
CREATE POLICY "health_records_delete_guardian" ON public.pet_health_records FOR DELETE
  USING (public.is_pet_guardian(pet_id, auth.uid()) OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. GRANTS e RELOAD SCHEMA
-- ----------------------------------------------------------------------------
GRANT SELECT ON public.pet_tutors TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pet_tutors TO authenticated;
GRANT ALL PRIVILEGES ON public.pet_tutors TO service_role;
NOTIFY pgrst, 'reload schema';

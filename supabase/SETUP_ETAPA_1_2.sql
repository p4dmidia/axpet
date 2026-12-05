-- ============================================================================
-- AXPET — SETUP COMPLETO DO BANCO (Etapa 1.2)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (1:1 com auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  is_tutor boolean NOT NULL DEFAULT true,
  is_provider boolean NOT NULL DEFAULT false,
  is_admin boolean NOT NULL DEFAULT false,
  is_blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. PLATFORM SETTINGS (Regras configuráveis pelo Admin — singleton id = 1)
-- Valor 0 = regra não se aplica
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  platform_name text NOT NULL DEFAULT 'AXPET — Rede Social Pet',
  support_email text NOT NULL DEFAULT 'contato@axpet.com.br',
  support_phone text NOT NULL DEFAULT '',
  instagram_url text NOT NULL DEFAULT '',
  facebook_url text NOT NULL DEFAULT '',
  default_search_radius_km numeric(6,2) NOT NULL DEFAULT 15,
  free_cancellation_hours int NOT NULL DEFAULT 24,
  late_cancellation_refund_percent numeric(5,2) NOT NULL DEFAULT 50,
  provider_confirm_timeout_hours int NOT NULL DEFAULT 12,
  payout_release_days int NOT NULL DEFAULT 2,
  manual_provider_approval boolean NOT NULL DEFAULT true,
  story_duration_hours int NOT NULL DEFAULT 24,
  caramelo_welcome_message text NOT NULL DEFAULT 'Oi! Eu sou o Caramelo IA 🐾 Como posso ajudar você e seu pet hoje?',
  caramelo_system_prompt text NOT NULL DEFAULT 'Você é o Caramelo IA, mascote carinhoso e prestativo da AXPET. Ajude tutores com dúvidas sobre a plataforma, cuidados básicos com pets, busca de serviços próximos e indicação de produtos. NUNCA dê diagnóstico veterinário nem prescreva medicamentos: diante de sintomas, oriente procurar um veterinário e indique os veterinários próximos na AXPET.',
  terms_of_use text NOT NULL DEFAULT 'Termos de Uso da AXPET.',
  privacy_policy text NOT NULL DEFAULT 'Política de Privacidade da AXPET.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. CATEGORIES (Serviços e Produtos — gerenciadas pelo Admin com comissão %)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('service', 'product')),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  icon text NOT NULL DEFAULT 'paw-print',
  commission_percent numeric(5,2) NOT NULL DEFAULT 10 CHECK (commission_percent >= 0 AND commission_percent <= 100),
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. PROVIDERS (Profissionais Autônomos e Empresas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('professional', 'company')),
  business_name text NOT NULL,
  slug text NOT NULL UNIQUE,
  document_type text NOT NULL CHECK (document_type IN ('cpf', 'cnpj')),
  document_number text NOT NULL,
  description text DEFAULT '',
  logo_url text,
  cover_url text,
  gallery_urls text[] NOT NULL DEFAULT '{}',
  phone text,
  whatsapp text,
  address_zip text,
  address_street text,
  address_number text,
  address_complement text,
  address_neighborhood text,
  address_city text,
  address_state text,
  latitude double precision,
  longitude double precision,
  serves_at_home boolean NOT NULL DEFAULT false,
  offers_local_delivery boolean NOT NULL DEFAULT false,
  local_delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  offers_pickup boolean NOT NULL DEFAULT true,
  approval_status text NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'suspended')),
  rejection_reason text,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0,
  rating_count int NOT NULL DEFAULT 0,
  asaas_wallet_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.provider_categories (
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (provider_id, category_id)
);

CREATE TABLE IF NOT EXISTS public.provider_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  name text NOT NULL,
  role_title text DEFAULT '',
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. PETS e CARTEIRINHA DE SAÚDE (Privada)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  species text NOT NULL CHECK (species IN ('dog', 'cat', 'other')),
  breed text DEFAULT '',
  birth_date date,
  age_label text DEFAULT '',
  size text NOT NULL DEFAULT 'medium' CHECK (size IN ('small', 'medium', 'large', 'giant')),
  sex text NOT NULL DEFAULT 'male' CHECK (sex IN ('male', 'female')),
  bio text DEFAULT '',
  avatar_url text,
  cover_url text,
  followers_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pet_health_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN ('vaccine', 'weight', 'allergy', 'note')),
  title text NOT NULL,
  details text DEFAULT '',
  value_numeric numeric(6,2),
  record_date date NOT NULL DEFAULT CURRENT_DATE,
  next_due_date date,
  attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. SERVICES, AVAILABILITY, BLOCKS e APPOINTMENTS (com trava anti-conflito)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id),
  name text NOT NULL,
  description text DEFAULT '',
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  duration_minutes int NOT NULL DEFAULT 60 CHECK (duration_minutes >= 15),
  serves_at_home boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.provider_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES public.provider_staff(id) ON DELETE CASCADE,
  day_of_week int NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS public.provider_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES public.provider_staff(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reason text DEFAULT '',
  CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES public.provider_staff(id) ON DELETE SET NULL,
  slot_owner_id uuid NOT NULL,
  service_id uuid NOT NULL REFERENCES public.services(id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN ('pending_confirmation', 'confirmed', 'completed', 'cancelled')),
  price_total numeric(10,2) NOT NULL DEFAULT 0,
  commission_percent numeric(5,2) NOT NULL DEFAULT 0,
  commission_amount numeric(10,2) NOT NULL DEFAULT 0,
  provider_amount numeric(10,2) NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'refunded', 'partial_refund')),
  notes text DEFAULT '',
  share_health_card boolean NOT NULL DEFAULT false,
  cancelled_by uuid REFERENCES public.profiles(id),
  cancellation_reason text,
  confirm_deadline_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_no_overlap;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_no_overlap
  EXCLUDE USING gist (
    slot_owner_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status IN ('pending_confirmation', 'confirmed'));

-- ----------------------------------------------------------------------------
-- 7. NOTIFICATIONS e HOME BANNERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  link_url text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.home_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text DEFAULT '',
  image_url text NOT NULL,
  link_url text DEFAULT '/servicos',
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. ÍNDICES DE PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_providers_approval_geo ON public.providers(approval_status, latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_services_provider_active ON public.services(provider_id, category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_time ON public.appointments(provider_id, starts_at, status);
CREATE INDEX IF NOT EXISTS idx_appointments_tutor_time ON public.appointments(tutor_id, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_pets_tutor ON public.pets(tutor_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_banners ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true AND is_blocked = false
  );
$$;

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public" ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "settings_select_public" ON public.platform_settings;
CREATE POLICY "settings_select_public" ON public.platform_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "settings_update_admin" ON public.platform_settings;
CREATE POLICY "settings_update_admin" ON public.platform_settings FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "categories_select_public" ON public.categories;
CREATE POLICY "categories_select_public" ON public.categories FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "categories_write_admin" ON public.categories;
CREATE POLICY "categories_write_admin" ON public.categories FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "providers_select" ON public.providers;
CREATE POLICY "providers_select" ON public.providers FOR SELECT
  USING (approval_status = 'approved' OR user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "providers_insert_own" ON public.providers;
CREATE POLICY "providers_insert_own" ON public.providers FOR INSERT
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "providers_update_own_or_admin" ON public.providers;
CREATE POLICY "providers_update_own_or_admin" ON public.providers FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "provider_categories_select" ON public.provider_categories;
CREATE POLICY "provider_categories_select" ON public.provider_categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "provider_categories_manage" ON public.provider_categories;
CREATE POLICY "provider_categories_manage" ON public.provider_categories FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "provider_staff_select" ON public.provider_staff;
CREATE POLICY "provider_staff_select" ON public.provider_staff FOR SELECT USING (true);
DROP POLICY IF EXISTS "provider_staff_manage" ON public.provider_staff;
CREATE POLICY "provider_staff_manage" ON public.provider_staff FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "pets_select_public" ON public.pets;
CREATE POLICY "pets_select_public" ON public.pets FOR SELECT USING (true);
DROP POLICY IF EXISTS "pets_manage_own" ON public.pets;
CREATE POLICY "pets_manage_own" ON public.pets FOR ALL
  USING (tutor_id = auth.uid() OR public.is_admin())
  WITH CHECK (tutor_id = auth.uid() OR public.is_admin());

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
        AND a.status IN ('pending_confirmation', 'confirmed')
        AND pr.user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "health_records_manage_own" ON public.pet_health_records;
CREATE POLICY "health_records_manage_own" ON public.pet_health_records FOR ALL
  USING (EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.pets pt WHERE pt.id = pet_id AND pt.tutor_id = auth.uid()));

DROP POLICY IF EXISTS "services_select" ON public.services;
CREATE POLICY "services_select" ON public.services FOR SELECT
  USING (
    is_active = true
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "services_manage" ON public.services;
CREATE POLICY "services_manage" ON public.services FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "availability_select" ON public.provider_availability;
CREATE POLICY "availability_select" ON public.provider_availability FOR SELECT USING (true);
DROP POLICY IF EXISTS "availability_manage" ON public.provider_availability;
CREATE POLICY "availability_manage" ON public.provider_availability FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "blocks_select" ON public.provider_blocks;
CREATE POLICY "blocks_select" ON public.provider_blocks FOR SELECT USING (true);
DROP POLICY IF EXISTS "blocks_manage" ON public.provider_blocks;
CREATE POLICY "blocks_manage" ON public.provider_blocks FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "appointments_select_parties" ON public.appointments;
CREATE POLICY "appointments_select_parties" ON public.appointments FOR SELECT
  USING (
    tutor_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "appointments_insert_tutor" ON public.appointments;
CREATE POLICY "appointments_insert_tutor" ON public.appointments FOR INSERT
  WITH CHECK (tutor_id = auth.uid());
DROP POLICY IF EXISTS "appointments_update_parties" ON public.appointments;
CREATE POLICY "appointments_update_parties" ON public.appointments FOR UPDATE
  USING (
    tutor_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT USING (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE USING (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_insert_auth" ON public.notifications;
CREATE POLICY "notifications_insert_auth" ON public.notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "banners_select_public" ON public.home_banners;
CREATE POLICY "banners_select_public" ON public.home_banners FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "banners_write_admin" ON public.home_banners;
CREATE POLICY "banners_write_admin" ON public.home_banners FOR ALL USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. CATEGORIAS INICIAIS (Serviços e Produtos)
-- ----------------------------------------------------------------------------
INSERT INTO public.categories (kind, name, slug, icon, commission_percent, sort_order) VALUES
  ('service', 'Veterinário', 'veterinario', 'stethoscope', 10, 1),
  ('service', 'Banho e Tosa', 'banho-e-tosa', 'sparkles', 10, 2),
  ('service', 'Adestrador', 'adestrador', 'award', 10, 3),
  ('service', 'Passeador', 'passeador', 'footprints', 10, 4),
  ('service', 'Hotel Pet', 'hotel-pet', 'home', 10, 5),
  ('service', 'Creche Pet', 'creche-pet', 'sun', 10, 6),
  ('service', 'Cuidador (Pet Sitter)', 'cuidador', 'heart', 10, 7),
  ('product', 'Ração', 'racao', 'bone', 8, 1),
  ('product', 'Petiscos', 'petiscos', 'cookie', 8, 2),
  ('product', 'Brinquedos', 'brinquedos', 'gamepad-2', 10, 3),
  ('product', 'Acessórios', 'acessorios', 'tag', 10, 4),
  ('product', 'Higiene', 'higiene', 'droplets', 8, 5),
  ('product', 'Farmácia', 'farmacia', 'pill', 8, 6)
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 11. BUCKETS DE STORAGE E POLÍTICAS
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('pets', 'pets', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('providers', 'providers', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('products', 'products', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('social-media', 'social-media', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']),
  ('banners', 'banners', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_buckets" ON storage.objects;
CREATE POLICY "public_read_buckets" ON storage.objects
  FOR SELECT
  USING (bucket_id IN ('avatars', 'pets', 'providers', 'products', 'social-media', 'banners'));

DROP POLICY IF EXISTS "auth_upload_own_folder" ON storage.objects;
CREATE POLICY "auth_upload_own_folder" ON storage.objects
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND bucket_id IN ('avatars', 'pets', 'providers', 'products', 'social-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "auth_update_own_folder" ON storage.objects;
CREATE POLICY "auth_update_own_folder" ON storage.objects
  FOR UPDATE
  USING (
    auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "auth_delete_own_folder" ON storage.objects;
CREATE POLICY "auth_delete_own_folder" ON storage.objects
  FOR DELETE
  USING (
    auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admin pode gerenciar banners
DROP POLICY IF EXISTS "admin_manage_banners" ON storage.objects;
CREATE POLICY "admin_manage_banners" ON storage.objects
  FOR ALL
  USING (bucket_id = 'banners' AND public.is_admin())
  WITH CHECK (bucket_id = 'banners' AND public.is_admin());

-- ----------------------------------------------------------------------------
-- 12. GRANTS DE PERMISSÃO PARA API SUPABASE (anon, authenticated, service_role)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
NOTIFY pgrst, 'reload schema';

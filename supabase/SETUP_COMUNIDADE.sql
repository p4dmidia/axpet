-- ============================================================================
-- AXPET — SETUP COMUNIDADE PET (Etapa 18)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PLATFORM SETTINGS: regras configuráveis da Comunidade Pet
-- ----------------------------------------------------------------------------
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS community_require_approval boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS community_rules text NOT NULL DEFAULT E'1. Respeito acima de tudo: trate tutores, profissionais e empresas com educação.\n2. Bem-estar animal em primeiro lugar: é proibido qualquer conteúdo de maus-tratos, venda irregular de animais ou incentivo a práticas perigosas.\n3. Doações e pedidos de ajuda verdadeiros: informe cidade, situação real e canal de contato para facilitar o apoio.\n4. Sem spam ou golpes: não publique correntes, links suspeitos ou anúncios repetitivos.\n5. Saúde do pet: dicas da comunidade não substituem consulta veterinária presencial.\n6. Moderação ativa: publicações fora das regras podem ser ocultadas ou removidas pela equipe AXPET.';

-- ----------------------------------------------------------------------------
-- 2. TABELA DE MEMBROS DA COMUNIDADE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'banned')),
  accepted_rules_at timestamptz NOT NULL DEFAULT now(),
  join_message text NOT NULL DEFAULT '',
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_members_status
  ON public.community_members(status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. TABELA DE PUBLICAÇÕES DA COMUNIDADE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_provider_id uuid REFERENCES public.providers(id) ON DELETE SET NULL,
  topic text NOT NULL CHECK (topic IN ('donation', 'help_request', 'lost_found', 'announcement', 'looking_for', 'chat')),
  title text NOT NULL,
  content text NOT NULL,
  image_url text,
  city text NOT NULL DEFAULT '',
  contact_info text NOT NULL DEFAULT '',
  is_pinned boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  moderation_note text,
  likes_count int NOT NULL DEFAULT 0,
  comments_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_posts_feed
  ON public.community_posts(status, is_pinned DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_topic
  ON public.community_posts(topic, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. CURTIDAS E COMENTÁRIOS DA COMUNIDADE + TRIGGERS DE CONTADOR
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_post_likes (
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.community_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_comments_post
  ON public.community_comments(post_id, created_at ASC);

CREATE OR REPLACE FUNCTION public.sync_community_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_posts
      SET likes_count = likes_count + 1
      WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.community_posts
      SET likes_count = GREATEST(0, likes_count - 1)
      WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_likes_count ON public.community_post_likes;
CREATE TRIGGER trg_community_likes_count
  AFTER INSERT OR DELETE ON public.community_post_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_community_likes_count();

CREATE OR REPLACE FUNCTION public.sync_community_comments_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_posts
      SET comments_count = comments_count + 1
      WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.community_posts
      SET comments_count = GREATEST(0, comments_count - 1)
      WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_comments_count ON public.community_comments;
CREATE TRIGGER trg_community_comments_count
  AFTER INSERT OR DELETE ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_community_comments_count();

-- Permite denunciar publicações da comunidade na tabela reports (se existir)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'reports'
  ) THEN
    ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_target_type_check;
    ALTER TABLE public.reports
      ADD CONSTRAINT reports_target_type_check
      CHECK (target_type IN ('post', 'comment', 'provider', 'user', 'product', 'community_post'));
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 5. FUNÇÃO AUXILIAR E POLÍTICAS RLS (Segurança por usuário)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_approved_community_member(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members
    WHERE user_id = uid AND status = 'approved'
  ) OR public.is_admin();
$$;

ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;

-- community_members
DROP POLICY IF EXISTS "community_members_select" ON public.community_members;
CREATE POLICY "community_members_select" ON public.community_members FOR SELECT
  USING (
    status = 'approved'
    OR user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "community_members_insert_own" ON public.community_members;
CREATE POLICY "community_members_insert_own" ON public.community_members FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND status IN ('pending', 'approved')
  );

DROP POLICY IF EXISTS "community_members_update_admin" ON public.community_members;
CREATE POLICY "community_members_update_admin" ON public.community_members FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "community_members_delete_own_or_admin" ON public.community_members;
CREATE POLICY "community_members_delete_own_or_admin" ON public.community_members FOR DELETE
  USING (user_id = auth.uid() OR public.is_admin());

-- community_posts
DROP POLICY IF EXISTS "community_posts_select" ON public.community_posts;
CREATE POLICY "community_posts_select" ON public.community_posts FOR SELECT
  USING (
    status = 'published'
    OR author_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "community_posts_insert_member" ON public.community_posts;
CREATE POLICY "community_posts_insert_member" ON public.community_posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND author_id = auth.uid()
    AND public.is_approved_community_member(auth.uid())
    AND (is_pinned = false OR public.is_admin())
  );

DROP POLICY IF EXISTS "community_posts_update_own_or_admin" ON public.community_posts;
CREATE POLICY "community_posts_update_own_or_admin" ON public.community_posts FOR UPDATE
  USING (author_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "community_posts_delete_own_or_admin" ON public.community_posts;
CREATE POLICY "community_posts_delete_own_or_admin" ON public.community_posts FOR DELETE
  USING (author_id = auth.uid() OR public.is_admin());

-- community_post_likes
DROP POLICY IF EXISTS "community_likes_select" ON public.community_post_likes;
CREATE POLICY "community_likes_select" ON public.community_post_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "community_likes_insert_member" ON public.community_post_likes;
CREATE POLICY "community_likes_insert_member" ON public.community_post_likes FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND public.is_approved_community_member(auth.uid())
  );

DROP POLICY IF EXISTS "community_likes_delete_own" ON public.community_post_likes;
CREATE POLICY "community_likes_delete_own" ON public.community_post_likes FOR DELETE
  USING (user_id = auth.uid() OR public.is_admin());

-- community_comments
DROP POLICY IF EXISTS "community_comments_select" ON public.community_comments;
CREATE POLICY "community_comments_select" ON public.community_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "community_comments_insert_member" ON public.community_comments;
CREATE POLICY "community_comments_insert_member" ON public.community_comments FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND author_id = auth.uid()
    AND public.is_approved_community_member(auth.uid())
  );

DROP POLICY IF EXISTS "community_comments_delete_own_or_admin" ON public.community_comments;
CREATE POLICY "community_comments_delete_own_or_admin" ON public.community_comments FOR DELETE
  USING (author_id = auth.uid() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. DADOS REAIS INICIAIS (membros e publicações de exemplo da Comunidade Pet)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_admin_id uuid;
  v_camila_id uuid;
  v_patinhas_user_id uuid;
  v_patinhas_prov_id uuid;
BEGIN
  SELECT id INTO v_admin_id FROM public.profiles WHERE email = 'admin@axpet.com.br' LIMIT 1;
  SELECT id INTO v_camila_id FROM public.profiles WHERE email = 'camila@axpet.com.br' LIMIT 1;
  SELECT id INTO v_patinhas_user_id FROM public.profiles WHERE email = 'patinhas@axpet.com.br' LIMIT 1;
  SELECT id INTO v_patinhas_prov_id FROM public.providers WHERE user_id = v_patinhas_user_id LIMIT 1;

  IF v_admin_id IS NOT NULL THEN
    INSERT INTO public.community_members (user_id, status, join_message, reviewed_by, reviewed_at)
    VALUES (v_admin_id, 'approved', 'Equipe AXPET', v_admin_id, now())
    ON CONFLICT (user_id) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM public.community_posts WHERE is_pinned = true) THEN
      INSERT INTO public.community_posts (author_id, topic, title, content, city, is_pinned, status)
      VALUES (
        v_admin_id,
        'announcement',
        'Bem-vindos à Comunidade Pet da AXPET!',
        E'Este espaço foi criado para aproximar tutores, pets, profissionais e empresas parceiras!\n\nUse os temas para divulgar adoções, pedir ou oferecer doações de ração e acessórios, avisar sobre pets perdidos/encontrados e trocar dicas de cuidado. Lembre-se de seguir as Regras de Boa Conduta.',
        'Brasil',
        true,
        'published'
      );
    END IF;
  END IF;

  IF v_camila_id IS NOT NULL THEN
    INSERT INTO public.community_members (user_id, status, join_message, reviewed_by, reviewed_at)
    VALUES (v_camila_id, 'approved', 'Tutora do Thor! Quero participar e ajudar.', v_admin_id, now())
    ON CONFLICT (user_id) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM public.community_posts WHERE author_id = v_camila_id) THEN
      INSERT INTO public.community_posts (author_id, topic, title, content, city, contact_info, status)
      VALUES (
        v_camila_id,
        'donation',
        'Doando coleira peitoral tamanho M e potinhos de inox',
        'O Thor cresceu rápido e a coleira peitoral M ficou pequena! Está super conservada e higienizada. Quero doar para algum tutor ou protetor que esteja precisando.',
        'São Paulo - SP',
        '(11) 99999-1111',
        'published'
      );
    END IF;
  END IF;

  IF v_patinhas_user_id IS NOT NULL THEN
    INSERT INTO public.community_members (user_id, status, join_message, reviewed_by, reviewed_at)
    VALUES (v_patinhas_user_id, 'approved', 'Petshop Patinhas Felizes apoiando a comunidade!', v_admin_id, now())
    ON CONFLICT (user_id) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM public.community_posts WHERE author_id = v_patinhas_user_id) THEN
      INSERT INTO public.community_posts (author_id, author_provider_id, topic, title, content, city, contact_info, status)
      VALUES (
        v_patinhas_user_id,
        v_patinhas_prov_id,
        'help_request',
        'Campanha de arrecadação de ração para abrigo parceiro',
        'Estamos recebendo doações de ração fechada para cães e gatos durante toda esta semana em nossa loja! Quem puder contribuir com qualquer quantidade ajuda muito os resgatados.',
        'São Paulo - SP',
        '(11) 98888-2222',
        'published'
      );
    END IF;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 7. GRANTS e RELOAD SCHEMA
-- ----------------------------------------------------------------------------
GRANT SELECT ON public.community_members, public.community_posts, public.community_post_likes, public.community_comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_members, public.community_posts, public.community_post_likes, public.community_comments TO authenticated;
GRANT ALL PRIVILEGES ON public.community_members, public.community_posts, public.community_post_likes, public.community_comments TO service_role;
NOTIFY pgrst, 'reload schema';

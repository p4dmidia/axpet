-- ============================================================================
-- AXPET — SETUP COMPLETO DO BLOCO B (MVP: Etapas 8 a 13)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PRODUCTS, ORDERS e ORDER_ITEMS (Etapa 9 - E-commerce Pet)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id),
  name text NOT NULL,
  description text DEFAULT '',
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  promo_price numeric(10,2) CHECK (promo_price IS NULL OR promo_price >= 0),
  stock_qty int NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  image_urls text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0,
  rating_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_group_id uuid NOT NULL DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  delivery_method text NOT NULL CHECK (delivery_method IN ('pickup', 'local_delivery')),
  delivery_address jsonb,
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  commission_amount numeric(10,2) NOT NULL DEFAULT 0,
  provider_amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'preparing', 'ready_or_shipped', 'delivered', 'cancelled')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'refunded')),
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  product_name text NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  unit_price numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  commission_percent numeric(5,2) NOT NULL DEFAULT 0
);

-- ----------------------------------------------------------------------------
-- 2. PAYMENTS (Etapa 8 - Pagamentos Asaas PIX/Cartão + Split)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.providers(id) ON DELETE SET NULL,
  reference_type text NOT NULL CHECK (reference_type IN ('appointment', 'order_group')),
  reference_id uuid NOT NULL,
  gateway text NOT NULL DEFAULT 'asaas',
  gateway_payment_id text,
  method text NOT NULL CHECK (method IN ('pix', 'credit_card')),
  amount_total numeric(10,2) NOT NULL DEFAULT 0,
  platform_fee numeric(10,2) NOT NULL DEFAULT 0,
  provider_net numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded')),
  pix_qr_code text,
  pix_copy_paste text,
  invoice_url text,
  release_at timestamptz,
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. REDE SOCIAL: POSTS, LIKES, COMMENTS, SAVES, TAGS, STORIES, FOLLOWS (Etapa 10)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id uuid REFERENCES public.pets(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.providers(id) ON DELETE CASCADE,
  post_type text NOT NULL DEFAULT 'feed' CHECK (post_type IN ('feed', 'reel')),
  caption text DEFAULT '',
  media_urls text[] NOT NULL DEFAULT '{}',
  media_type text NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  likes_count int NOT NULL DEFAULT 0,
  comments_count int NOT NULL DEFAULT 0,
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.post_likes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.post_saves (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.post_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.services(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id uuid REFERENCES public.pets(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.providers(id) ON DELETE CASCADE,
  media_url text NOT NULL,
  media_type text NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  caption text DEFAULT '',
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('pet', 'provider')),
  target_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (follower_user_id, target_type, target_id)
);

-- ----------------------------------------------------------------------------
-- 4. REVIEWS e REPORTS (Etapas 11 e 13)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  appointment_id uuid UNIQUE REFERENCES public.appointments(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text DEFAULT '',
  provider_reply text,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('post', 'comment', 'pet', 'provider')),
  target_id uuid NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. ÍNDICES DE PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_provider_cat ON public.products(provider_id, category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_orders_tutor ON public.orders(tutor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_provider ON public.orders(provider_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_ref ON public.payments(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON public.payments(provider_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_feed ON public.posts(post_type, is_hidden, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stories_expires ON public.stories(expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_provider ON public.reviews(provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Products
DROP POLICY IF EXISTS "products_select" ON public.products;
CREATE POLICY "products_select" ON public.products FOR SELECT
  USING (
    is_active = true
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "products_manage" ON public.products;
CREATE POLICY "products_manage" ON public.products FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid() AND p.type = 'company')
    OR public.is_admin()
  );

-- Orders & Order Items
DROP POLICY IF EXISTS "orders_select_parties" ON public.orders;
CREATE POLICY "orders_select_parties" ON public.orders FOR SELECT
  USING (
    tutor_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "orders_insert_tutor" ON public.orders;
CREATE POLICY "orders_insert_tutor" ON public.orders FOR INSERT WITH CHECK (tutor_id = auth.uid());
DROP POLICY IF EXISTS "orders_update_parties" ON public.orders;
CREATE POLICY "orders_update_parties" ON public.orders FOR UPDATE
  USING (
    tutor_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "order_items_select" ON public.order_items;
CREATE POLICY "order_items_select" ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.tutor_id = auth.uid() OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = o.provider_id AND p.user_id = auth.uid()) OR public.is_admin())
    )
  );
DROP POLICY IF EXISTS "order_items_insert" ON public.order_items;
CREATE POLICY "order_items_insert" ON public.order_items FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.tutor_id = auth.uid()));

-- Payments
DROP POLICY IF EXISTS "payments_select_parties" ON public.payments;
CREATE POLICY "payments_select_parties" ON public.payments FOR SELECT
  USING (
    payer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "payments_insert_payer" ON public.payments;
CREATE POLICY "payments_insert_payer" ON public.payments FOR INSERT WITH CHECK (payer_id = auth.uid());
DROP POLICY IF EXISTS "payments_update_parties" ON public.payments;
CREATE POLICY "payments_update_parties" ON public.payments FOR UPDATE
  USING (payer_id = auth.uid() OR public.is_admin());

-- Posts, Likes, Comments, Saves, Tags
DROP POLICY IF EXISTS "posts_select" ON public.posts;
CREATE POLICY "posts_select" ON public.posts FOR SELECT USING (is_hidden = false OR author_user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "posts_manage_own" ON public.posts;
CREATE POLICY "posts_manage_own" ON public.posts FOR ALL
  USING (author_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "post_likes_select" ON public.post_likes;
CREATE POLICY "post_likes_select" ON public.post_likes FOR SELECT USING (true);
DROP POLICY IF EXISTS "post_likes_manage" ON public.post_likes;
CREATE POLICY "post_likes_manage" ON public.post_likes FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "post_comments_select" ON public.post_comments;
CREATE POLICY "post_comments_select" ON public.post_comments FOR SELECT USING (true);
DROP POLICY IF EXISTS "post_comments_insert" ON public.post_comments;
CREATE POLICY "post_comments_insert" ON public.post_comments FOR INSERT WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "post_comments_delete" ON public.post_comments;
CREATE POLICY "post_comments_delete" ON public.post_comments FOR DELETE USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "post_saves_own" ON public.post_saves;
CREATE POLICY "post_saves_own" ON public.post_saves FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "post_tags_select" ON public.post_tags;
CREATE POLICY "post_tags_select" ON public.post_tags FOR SELECT USING (true);
DROP POLICY IF EXISTS "post_tags_manage" ON public.post_tags;
CREATE POLICY "post_tags_manage" ON public.post_tags FOR ALL
  USING (EXISTS (SELECT 1 FROM public.posts pt WHERE pt.id = post_id AND pt.author_user_id = auth.uid()) OR public.is_admin());

-- Stories & Follows
DROP POLICY IF EXISTS "stories_select" ON public.stories;
CREATE POLICY "stories_select" ON public.stories FOR SELECT USING (expires_at IS NULL OR expires_at > now() OR author_user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "stories_manage_own" ON public.stories;
CREATE POLICY "stories_manage_own" ON public.stories FOR ALL
  USING (author_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "follows_select" ON public.follows;
CREATE POLICY "follows_select" ON public.follows FOR SELECT USING (true);
DROP POLICY IF EXISTS "follows_manage" ON public.follows;
CREATE POLICY "follows_manage" ON public.follows FOR ALL USING (follower_user_id = auth.uid()) WITH CHECK (follower_user_id = auth.uid());

-- Reviews
DROP POLICY IF EXISTS "reviews_select" ON public.reviews;
CREATE POLICY "reviews_select" ON public.reviews FOR SELECT USING (true);
DROP POLICY IF EXISTS "reviews_insert_author" ON public.reviews;
CREATE POLICY "reviews_insert_author" ON public.reviews FOR INSERT WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS "reviews_update_reply" ON public.reviews;
CREATE POLICY "reviews_update_reply" ON public.reviews FOR UPDATE
  USING (
    author_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid())
    OR public.is_admin()
  );

-- Reports
DROP POLICY IF EXISTS "reports_insert_auth" ON public.reports;
CREATE POLICY "reports_insert_auth" ON public.reports FOR INSERT WITH CHECK (reporter_id = auth.uid());
DROP POLICY IF EXISTS "reports_admin_all" ON public.reports;
CREATE POLICY "reports_admin_all" ON public.reports FOR ALL USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. GRANTS PARA API SUPABASE
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
NOTIFY pgrst, 'reload schema';

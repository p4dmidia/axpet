-- ============================================================================
-- AXPET — SETUP ETAPA C.6 (Eventos e Ingressos — Comunidade Pet)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. Configurações de Eventos no Admin
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS event_fee_percent numeric(5,2) NOT NULL DEFAULT 10.00,
  ADD COLUMN IF NOT EXISTS event_fee_mode text NOT NULL DEFAULT 'add'
    CHECK (event_fee_mode IN ('add', 'deduct')),
  ADD COLUMN IF NOT EXISTS event_payout_release_days int NOT NULL DEFAULT 3;

-- 2. Promotores de Eventos
CREATE TABLE IF NOT EXISTS public.event_promoters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  document_number text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  pix_key text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Eventos Pet
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES public.event_promoters(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Encontro Pet',
  cover_url text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  venue_name text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  is_online boolean NOT NULL DEFAULT false,
  online_url text,
  approval_status text NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_approval_starts
  ON public.events(approval_status, is_published, starts_at ASC);
CREATE INDEX IF NOT EXISTS idx_events_promoter
  ON public.events(promoter_id, created_at DESC);

-- 4. Lotes de Ingressos
CREATE TABLE IF NOT EXISTS public.event_ticket_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  quantity_total int NOT NULL CHECK (quantity_total > 0),
  quantity_sold int NOT NULL DEFAULT 0 CHECK (quantity_sold >= 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_ticket_lots_event
  ON public.event_ticket_lots(event_id, sort_order ASC);

-- 5. Ingressos emitidos (com QR Code único e Check-in anti-duplicidade)
CREATE TABLE IF NOT EXISTS public.event_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  lot_id uuid NOT NULL REFERENCES public.event_ticket_lots(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  order_group_id uuid NOT NULL DEFAULT gen_random_uuid(),
  attendee_name text NOT NULL,
  attendee_email text NOT NULL DEFAULT '',
  qr_code_token text NOT NULL UNIQUE,
  ticket_price numeric(10,2) NOT NULL DEFAULT 0,
  platform_fee numeric(10,2) NOT NULL DEFAULT 0,
  buyer_total numeric(10,2) NOT NULL DEFAULT 0,
  promoter_net numeric(10,2) NOT NULL DEFAULT 0,
  fee_mode text NOT NULL DEFAULT 'add' CHECK (fee_mode IN ('add', 'deduct')),
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'valid', 'checked_in', 'cancelled')),
  checked_in_at timestamptz,
  checked_in_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_tickets_buyer
  ON public.event_tickets(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_event_tickets_event
  ON public.event_tickets(event_id, status);
CREATE INDEX IF NOT EXISTS idx_event_tickets_order_group
  ON public.event_tickets(order_group_id);
CREATE INDEX IF NOT EXISTS idx_event_tickets_qr
  ON public.event_tickets(upper(qr_code_token));

-- 6. RLS
ALTER TABLE public.event_promoters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_ticket_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_tickets ENABLE ROW LEVEL SECURITY;

-- event_promoters
DROP POLICY IF EXISTS "event_promoters_select_own_or_admin" ON public.event_promoters;
CREATE POLICY "event_promoters_select_own_or_admin" ON public.event_promoters FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "event_promoters_insert_own" ON public.event_promoters;
CREATE POLICY "event_promoters_insert_own" ON public.event_promoters FOR INSERT
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "event_promoters_update_own_or_admin" ON public.event_promoters;
CREATE POLICY "event_promoters_update_own_or_admin" ON public.event_promoters FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- events: públicos se aprovados e publicados; promotor vê os próprios; admin vê tudo
DROP POLICY IF EXISTS "events_select_public_or_owner" ON public.events;
CREATE POLICY "events_select_public_or_owner" ON public.events FOR SELECT
  USING (
    (approval_status = 'approved' AND is_published = true)
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.event_promoters ep
      WHERE ep.id = events.promoter_id AND ep.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "events_insert_promoter" ON public.events;
CREATE POLICY "events_insert_promoter" ON public.events FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.event_promoters ep
      WHERE ep.id = events.promoter_id AND ep.user_id = auth.uid() AND ep.status = 'active'
    )
  );

DROP POLICY IF EXISTS "events_update_owner_or_admin" ON public.events;
CREATE POLICY "events_update_owner_or_admin" ON public.events FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.event_promoters ep
      WHERE ep.id = events.promoter_id AND ep.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.event_promoters ep
      WHERE ep.id = events.promoter_id AND ep.user_id = auth.uid()
    )
  );

-- event_ticket_lots: acompanha visibilidade do evento
DROP POLICY IF EXISTS "event_lots_select" ON public.event_ticket_lots;
CREATE POLICY "event_lots_select" ON public.event_ticket_lots FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.events ev
      WHERE ev.id = event_ticket_lots.event_id
        AND (
          (ev.approval_status = 'approved' AND ev.is_published = true)
          OR public.is_admin()
          OR EXISTS (
            SELECT 1 FROM public.event_promoters ep
            WHERE ep.id = ev.promoter_id AND ep.user_id = auth.uid()
          )
        )
    )
  );

DROP POLICY IF EXISTS "event_lots_manage_owner_or_admin" ON public.event_ticket_lots;
CREATE POLICY "event_lots_manage_owner_or_admin" ON public.event_ticket_lots FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events ev
      JOIN public.event_promoters ep ON ep.id = ev.promoter_id
      WHERE ev.id = event_ticket_lots.event_id AND ep.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events ev
      JOIN public.event_promoters ep ON ep.id = ev.promoter_id
      WHERE ev.id = event_ticket_lots.event_id AND ep.user_id = auth.uid()
    )
  );

-- event_tickets: comprador lê seus ingressos; promotor lê/faz check-in dos ingressos do seu evento; admin tudo
DROP POLICY IF EXISTS "event_tickets_select_parties" ON public.event_tickets;
CREATE POLICY "event_tickets_select_parties" ON public.event_tickets FOR SELECT
  USING (
    buyer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events ev
      JOIN public.event_promoters ep ON ep.id = ev.promoter_id
      WHERE ev.id = event_tickets.event_id AND ep.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "event_tickets_insert_buyer" ON public.event_tickets;
CREATE POLICY "event_tickets_insert_buyer" ON public.event_tickets FOR INSERT
  WITH CHECK (buyer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "event_tickets_update_promoter_or_admin" ON public.event_tickets;
CREATE POLICY "event_tickets_update_promoter_or_admin" ON public.event_tickets FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events ev
      JOIN public.event_promoters ep ON ep.id = ev.promoter_id
      WHERE ev.id = event_tickets.event_id AND ep.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.events ev
      JOIN public.event_promoters ep ON ep.id = ev.promoter_id
      WHERE ev.id = event_tickets.event_id AND ep.user_id = auth.uid()
    )
  );

-- 7. GRANTS e RELOAD SCHEMA
GRANT SELECT ON public.events, public.event_ticket_lots TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_promoters, public.events, public.event_ticket_lots, public.event_tickets TO authenticated;
GRANT ALL PRIVILEGES ON public.event_promoters, public.events, public.event_ticket_lots, public.event_tickets TO service_role;

NOTIFY pgrst, 'reload schema';

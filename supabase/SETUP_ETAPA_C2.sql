-- ============================================================================
-- AXPET — SETUP ETAPA C.2 (Fale Conosco, Central de Ajuda e Tour Guiado)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em RUN.
-- Projeto: https://igjcozylwdcjkvpgctwu.supabase.co
-- ============================================================================

-- 1. FALE CONOSCO E SUGESTÕES
CREATE TABLE IF NOT EXISTS public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  category text NOT NULL DEFAULT 'duvida'
    CHECK (category IN ('duvida', 'sugestao', 'reclamacao', 'parceria', 'problema_tecnico')),
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'answered', 'closed')),
  admin_reply text,
  replied_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_status
  ON public.support_messages(status, created_at DESC);

ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "support_insert_any" ON public.support_messages;
CREATE POLICY "support_insert_any" ON public.support_messages FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "support_select_own_or_admin" ON public.support_messages;
CREATE POLICY "support_select_own_or_admin" ON public.support_messages FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "support_update_admin" ON public.support_messages;
CREATE POLICY "support_update_admin" ON public.support_messages FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. CENTRAL / BIBLIOTECA DE AJUDA POR PERFIL
CREATE TABLE IF NOT EXISTS public.help_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audience text NOT NULL DEFAULT 'all'
    CHECK (audience IN ('all', 'tutor', 'provider', 'company')),
  category text NOT NULL DEFAULT 'Geral',
  question text NOT NULL,
  answer text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_help_articles_audience
  ON public.help_articles(audience, is_active, sort_order);

ALTER TABLE public.help_articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "help_articles_select" ON public.help_articles;
CREATE POLICY "help_articles_select" ON public.help_articles FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "help_articles_admin_manage" ON public.help_articles;
CREATE POLICY "help_articles_admin_manage" ON public.help_articles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. PROGRESSO DO TOUR GUIADO POR USUÁRIO (salvo no banco, sem localStorage)
CREATE TABLE IF NOT EXISTS public.user_tour_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tour_key text NOT NULL CHECK (tour_key IN ('tutor', 'provider', 'company')),
  dismissed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tour_key)
);

ALTER TABLE public.user_tour_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tour_progress_own" ON public.user_tour_progress;
CREATE POLICY "tour_progress_own" ON public.user_tour_progress FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 4. ARTIGOS INICIAIS DA CENTRAL DE AJUDA (somente se a tabela estiver vazia)
INSERT INTO public.help_articles (audience, category, question, answer, sort_order)
SELECT v.audience, v.category, v.question, v.answer, v.sort_order
FROM (VALUES
  ('tutor', 'Pets e Prontuário', 'Como cadastrar meu pet e manter a carteirinha de saúde?', 'Acesse Meu Perfil → Meus Pets → Cadastrar novo pet. Informe a data de nascimento (obrigatória), foto, capa e observações relevantes para especialistas. Depois, clique em Carteirinha para registrar vacinas, vermífugos, remédios, procedimentos e anexar exames em PDF ou foto.', 1),
  ('tutor', 'Pets e Prontuário', 'Como adicionar meu cônjuge ou familiar como co-tutor do mesmo pet?', 'Em Meus Pets, clique em Editar / Co-tutores no pet desejado, role até a seção Tutores e Co-tutores e digite o e-mail já cadastrado da pessoa na AXPET. Ela receberá uma notificação no sininho para aceitar e gerenciar junto a rede social, carteirinha e agendamentos.', 2),
  ('tutor', 'Agendamentos', 'Como agendar um serviço e cancelar se precisar?', 'Use a aba Buscar (/servicos) para encontrar profissionais ou petshops próximos, escolha o serviço, o pet, o horário livre e confirme. Em Minha Agenda você acompanha o status e pode cancelar seguindo o prazo de cancelamento gratuito configurado na plataforma.', 3),
  ('tutor', 'Comunidade Pet', 'Como participar da Comunidade Pet para divulgar doações ou achados e perdidos?', 'Acesse /comunidade logado, leia e aceite as Regras de Boa Conduta e clique em Pedir para participar. Assim que aprovado, você pode publicar com fotos por tema, curtir, comentar e ajudar outros tutores.', 4),
  ('provider', 'Cadastro e Horários', 'Como configurar horários de atendimento com intervalo de almoço?', 'No Painel Profissional → aba Horários, marque a caixinha "Fecha para o almoço? (2 turnos por dia)" no topo. Defina o 1º turno (manhã) e o 2º turno (tarde) de cada dia e salve. O sistema bloqueia automaticamente agendamentos no intervalo do almoço.', 5),
  ('provider', 'Agenda e Prontuário', 'Posso registrar remédios ou procedimentos na ficha do pet que atendi?', 'Sim! Em Painel → Agenda, nos agendamentos Confirmados ou Concluídos, clique em "+ Registrar procedimento / remédio na ficha". O registro fica salvo no prontuário do pet com o selo do seu estabelecimento, sem alterar os registros anteriores do tutor.', 6),
  ('company', 'Loja e Produtos', 'Como cadastrar produtos e acompanhar pedidos da minha loja?', 'Empresas com CNPJ validado têm acesso às abas Produtos e Pedidos no Painel. Clique em "+ Cadastrar produto" para adicionar fotos, preço promocional e estoque, e use os filtros internos para localizar rapidamente seus itens.', 7),
  ('company', 'Equipe', 'Como cadastrar funcionários para atenderem na minha clínica ou petshop?', 'Acesse Painel → Equipe e adicione cada profissional (banhista, veterinário, tosador). Na hora de agendar, o tutor poderá escolher um profissional específico ou "Sem preferência", evitando conflitos de agenda.', 8),
  ('all', 'Aplicativo PWA', 'Como instalar o aplicativo AXPET no celular ou tablet?', 'No Android (Chrome), toque em "Baixar app" no topo do site e confirme a instalação. No iPhone ou iPad, abra axpet.com.br no Safari, toque em Compartilhar (↑) e escolha "Adicionar à Tela de Início".', 9),
  ('all', 'Privacidade e LGPD', 'Meus dados e os exames do meu pet são seguros?', 'Sim! A carteirinha de saúde e os exames anexados ficam em área privada com acesso protegido por usuário (RLS) e links temporários. Você pode consultar todos os seus direitos em /lgpd.', 10)
) AS v(audience, category, question, answer, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.help_articles LIMIT 1);

-- 5. GRANTS e RELOAD SCHEMA
GRANT INSERT ON public.support_messages TO anon;
GRANT SELECT ON public.help_articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.support_messages, public.help_articles, public.user_tour_progress TO authenticated;
GRANT ALL PRIVILEGES ON public.support_messages, public.help_articles, public.user_tour_progress TO service_role;
NOTIFY pgrst, 'reload schema';

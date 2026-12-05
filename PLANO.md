# PLANO DO PROJETO — AXPET (Rede Social Pet)

> **Referências oficiais:** `FUNCIONALIDADES_AXPET.md` e `IDENTIDADE_VISUAL_AXPET.md`
> **Marcos:**
> - **Prévia funcionando:** 12/12/2026
> - **MVP completo:** 20/12/2026

---

## 0. Decisões Técnicas (Resumo em Linguagem Simples)

- **Framework Web (Frontend + Backend):** **Next.js 15 (App Router) + React + TypeScript** — permite construir telas rápidas (mobile-first), páginas públicas indexáveis no Google e rotas de API seguras no mesmo projeto, com publicação direta na Vercel.
- **Visual e Componentes:** **Tailwind CSS + Lucide Icons + Google Fonts (Baloo 2 e Nunito)** — acelera a implementação fiel da identidade roxo/laranja, cantos arredondados e animações leves sem código CSS repetitivo.
- **Banco de Dados, Login e Arquivos:** **Supabase (PostgreSQL + Auth + Storage)** — centraliza banco relacional, login (e-mail/senha + Google), regras de segurança por usuário (RLS) e upload de fotos/vídeos em um único serviço.
- **Formulários e Validação:** **React Hook Form + Zod** — garante validação clara em português, bloqueio de duplo clique durante o envio e proteção contra dados inválidos.
- **Mapas na Busca:** **Leaflet + OpenStreetMap + ViaCEP** — exibe profissionais no mapa e busca endereços por CEP sem custo por visualização no MVP.
- **Otimização de Fotos/Vídeos:** **Compressão no navegador (`browser-image-compression`) + paginação/rolagem infinita** — garante feed leve, carregamento rápido no celular e economia de armazenamento.
- **E-mails Transacionais:** **Resend** — envia notificações de agendamento e aprovação de cadastro com configuração simples e plano gratuito suficiente para o início.

### Sugestão de Gateway de Pagamento Brasileiro (PIX, Cartão e Split)
- **Escolha sugerida: Asaas.**
- Possui PIX instantâneo, cartão de crédito e **split automático nativo via API** (já separa a comissão da AXPET e o repasse para a subconta do profissional/empresa na hora do pagamento). Não cobra mensalidade fixa (apenas taxa por transação) e oferece ambiente de testes (sandbox) gratuito e rápido de integrar.

### Sugestão de IA para o Caramelo IA
- **Escolha sugerida: Google Gemini 2.5 Flash (Gemini API).**
- É extremamente rápido para chat em tempo real, fala português de forma natural e suporta *function calling* (para consultar profissionais próximos e produtos reais do banco de dados).
- **Custo aproximado:** cerca de US\$ 0,15 por 1 milhão de tokens de entrada e US\$ 0,60 por 1 milhão de tokens de saída — na prática, **1.000 conversas completas custam menos de R\$ 5,00**, com camada gratuita disponível para desenvolvimento e validação.

---

## 1. Perfis de Usuário e Permissões

Um mesmo usuário pode acumular o papel de **Tutor** com **Profissional** ou **Empresa** (ex.: um veterinário que também cadastra seus próprios pets).

| Perfil | O que pode VER | O que pode FAZER |
|---|---|---|
| **Visitante (não logado)** | Home, busca de serviços (lista e mapa), páginas públicas de profissionais/empresas/pets, vitrine de produtos, feed/reels públicos (somente leitura) | Criar conta, fazer login, navegar e pesquisar. Ao tentar curtir, comentar, agendar ou comprar, é redirecionado para login |
| **Tutor** | Tudo do visitante + sua agenda, seus pedidos, carteirinha privada dos seus pets, notificações, favoritos/salvos | Cadastrar/editar seus pets e carteirinha de saúde; buscar e agendar serviços; cancelar agendamentos (conforme regras); comprar produtos na loja; postar no feed/stories/reels em nome do pet; curtir, comentar, salvar, seguir e denunciar; avaliar serviços/produtos contratados; conversar com o Caramelo IA |
| **Profissional Autônomo** | Tudo de Tutor (se tiver pets) + seu Painel Profissional (resumo, agenda, serviços, horários/bloqueios, financeiro, avaliações recebidas) | Cadastrar perfil profissional (fica aguardando aprovação se regra ativa); gerenciar serviços, preços, duração e horários de atendimento; confirmar/concluir/cancelar agendamentos; responder avaliações; postar no feed/stories/reels marcando serviços; acompanhar valores a receber e recebidos |
| **Empresa (Petshop / Clínica / Hotel)** | Tudo de Profissional + gestão de funcionários, catálogo de produtos e painel de pedidos da loja | Tudo de Profissional + cadastrar funcionários com agendas próprias; cadastrar/editar produtos, promoções, estoque e taxa de entrega local; gerenciar status dos pedidos (Novo → Separando → Enviado/Pronto → Entregue); marcar produtos e serviços em postagens |
| **Admin (Equipe AXPET)** | Todos os usuários, cadastros pendentes, categorias, denúncias, banners, configurações globais e relatórios consolidados | Aprovar/recusar profissionais e empresas; bloquear/editar usuários; criar/editar categorias de serviços e produtos (e suas comissões); moderar denúncias (ocultar post/advertir/bloquear); gerenciar banners da home; editar todas as regras na página **Configurações** (incluindo prompt do Caramelo IA) |

---

## 2. Lista Completa de Telas (Prévia 12/12 vs MVP 20/12)

### Bloco A — PRÉVIA (até 12/12/2026)
Tudo funcionando com dados reais no Supabase, visual oficial AXPET e responsivo (mobile-first).

| # | Tela | Rota | Quem acessa | Marco |
|---|---|---|---|---|
| 1 | **Home AXPET** (cabeçalho, banners do admin, atalhos das 5 áreas, serviços perto de você, vitrine/feed com dados reais, faixa Caramelo, rodapé + menu inferior mobile) | `/` | Todos | **PRÉVIA (12/12)** |
| 2 | **Login e Recuperação de Senha** (e-mail/senha + Google) | `/entrar`, `/recuperar-senha` | Visitante | **PRÉVIA (12/12)** |
| 3 | **Cadastro** (escolha Tutor / Profissional / Empresa + dados e documentos) | `/cadastro` | Visitante | **PRÉVIA (12/12)** |
| 4 | **Meu Perfil e Meus Pets** (dados do tutor, lista de pets, botão ativar perfil profissional) | `/perfil`, `/perfil/pets` | Tutor | **PRÉVIA (12/12)** |
| 5 | **Cadastro/Edição do Pet + Carteirinha Privada** (vacinas, peso, alergias, saúde) | `/perfil/pets/novo`, `/perfil/pets/[id]/editar`, `/perfil/pets/[id]/carteirinha` | Tutor | **PRÉVIA (12/12)** |
| 6 | **Página Pública do Pet** (capa, avatar, dados, seguidores, grade de posts) | `/pet/[id]` | Todos | **PRÉVIA (12/12)** |
| 7 | **Busca de Serviços** (texto, filtros completos, alternância Lista / Mapa) | `/servicos` | Todos | **PRÉVIA (12/12)** |
| 8 | **Página Pública do Profissional / Empresa** (fotos, serviços, preços, horários, localização, avaliações, botão Agendar/Seguir) | `/profissional/[slug]` | Todos | **PRÉVIA (12/12)** |
| 9 | **Fluxo de Agendamento** (serviço → pet → funcionário opcional → data/horário livre → confirmação) | `/agendar/[providerId]` | Tutor | **PRÉVIA (12/12)** |
| 10 | **Minha Agenda (Tutor)** (agendamentos futuros/passados, detalhes, cancelar conforme regra) | `/agenda` | Tutor | **PRÉVIA (12/12)** |
| 11 | **Painel do Profissional / Empresa — Resumo e Agenda** (KPIs, calendário dia/semana, confirmar/concluir/cancelar) | `/painel`, `/painel/agenda` | Profissional / Empresa | **PRÉVIA (12/12)** |
| 12 | **Painel — Serviços, Horários/Bloqueios e Funcionários** | `/painel/servicos`, `/painel/horarios`, `/painel/equipe` | Profissional / Empresa | **PRÉVIA (12/12)** |
| 13 | **Painel — Perfil da Página** (fotos, endereço, atendimento domiciliar, entrega) | `/painel/perfil` | Profissional / Empresa | **PRÉVIA (12/12)** |
| 14 | **Notificações** (central de avisos do usuário) | `/notificacoes` | Logados | **PRÉVIA (12/12)** |
| 15 | **Admin — Visão Geral e Aprovação de Cadastros** | `/admin`, `/admin/aprovacoes` | Admin | **PRÉVIA (12/12)** |
| 16 | **Admin — Categorias (Serviços e Produtos) e Banners da Home** | `/admin/categorias`, `/admin/banners` | Admin | **PRÉVIA (12/12)** |
| 17 | **Admin — Página Configurações** (todas as regras de negócio + texto Caramelo IA) | `/admin/configuracoes` | Admin | **PRÉVIA (12/12)** |

### Bloco B — MVP COMPLETO (até 20/12/2026)

| # | Tela | Rota | Quem acessa | Marco |
|---|---|---|---|---|
| 18 | **Checkout de Agendamento (PIX/Cartão + Split)** | `/agendar/[providerId]` (etapa pagamento) | Tutor | **MVP (20/12)** |
| 19 | **Painel — Financeiro e Dados de Recebimento (Split)** | `/painel/financeiro` | Profissional / Empresa | **MVP (20/12)** |
| 20 | **Vitrine Geral da Loja (E-commerce Pet)** (busca, filtros, promoções) | `/loja` | Todos | **MVP (20/12)** |
| 21 | **Página do Produto** (galeria, descrição, estoque, loja, avaliações, adicionar ao carrinho) | `/loja/produto/[id]` | Todos | **MVP (20/12)** |
| 22 | **Carrinho Multi-loja e Checkout da Loja** (retirada ou entrega local + PIX/Cartão com split) | `/carrinho`, `/checkout` | Tutor | **MVP (20/12)** |
| 23 | **Meus Pedidos (Tutor)** (acompanhamento de status por loja) | `/pedidos` | Tutor | **MVP (20/12)** |
| 24 | **Painel Empresa — Produtos e Gestão de Pedidos** | `/painel/produtos`, `/painel/pedidos` | Empresa | **MVP (20/12)** |
| 25 | **Rede Social — Feed, Stories e Criação de Post** (curtir, comentar, salvar, marcar serviço/produto, denunciar) | `/feed`, `/postar` | Todos (ações: logados) | **MVP (20/12)** |
| 26 | **Rede Social — Reels** (vídeos verticais com rolagem infinita) | `/reels` | Todos | **MVP (20/12)** |
| 27 | **Avaliações** (modal/página para avaliar após serviço concluído ou pedido entregue + resposta do profissional) | `/avaliar/[tipo]/[id]` | Tutor / Profissional | **MVP (20/12)** |
| 28 | **Caramelo IA** (widget flutuante global com chat, histórico da sessão, links para serviços e produtos) | Global (todas as telas) | Todos | **MVP (20/12)** |
| 29 | **Admin — Usuários, Denúncias e Relatórios** | `/admin/usuarios`, `/admin/denuncias`, `/admin/relatorios` | Admin | **MVP (20/12)** |
| 30 | **Termos de Uso e Privacidade** (lidos direto das Configurações do Admin) | `/termos`, `/privacidade` | Todos | **MVP (20/12)** |

---

## 3. Estrutura do Banco de Dados (Supabase / PostgreSQL)

### 3.1 Tabelas, Campos Principais e Relações

1. **`profiles`** (1:1 com `auth.users`)
   - `id (uuid PK -> auth.users)`, `full_name`, `email`, `phone`, `avatar_url`, `is_tutor (bool default true)`, `is_provider (bool default false)`, `is_admin (bool default false)`, `is_blocked (bool default false)`, `created_at`, `updated_at`.
2. **`providers`** (Profissionais autônomos e Empresas; 1:1 com `profiles`)
   - `id (uuid PK)`, `user_id (uuid FK -> profiles, unique)`, `type ('professional' | 'company')`, `business_name`, `slug (unique)`, `document_type ('cpf' | 'cnpj')`, `document_number`, `description`, `logo_url`, `cover_url`, `gallery_urls (text[])`, `phone`, `whatsapp`, `address_zip`, `address_street`, `address_number`, `address_complement`, `address_neighborhood`, `address_city`, `address_state`, `latitude (double)`, `longitude (double)`, `serves_at_home (bool)`, `offers_local_delivery (bool)`, `local_delivery_fee (numeric)`, `offers_pickup (bool)`, `approval_status ('pending' | 'approved' | 'rejected' | 'suspended')`, `rejection_reason`, `rating_avg (numeric default 0)`, `rating_count (int default 0)`, `asaas_wallet_id`, `created_at`, `updated_at`.
3. **`categories`** (Categorias de serviços e produtos gerenciadas pelo admin)
   - `id (uuid PK)`, `kind ('service' | 'product')`, `name`, `slug (unique)`, `icon`, `commission_percent (numeric default 0)`, `sort_order (int)`, `is_active (bool default true)`.
4. **`provider_categories`** (N:N entre `providers` e `categories` de serviço)
   - `provider_id (FK -> providers)`, `category_id (FK -> categories)`, PK composta.
5. **`provider_staff`** (Funcionários de empresas)
   - `id (uuid PK)`, `provider_id (FK -> providers)`, `name`, `role_title`, `avatar_url`, `is_active (bool default true)`.
6. **`pets`**
   - `id (uuid PK)`, `tutor_id (FK -> profiles)`, `name`, `species ('dog' | 'cat' | 'other')`, `breed`, `birth_date`, `age_label`, `size ('small' | 'medium' | 'large' | 'giant')`, `sex ('male' | 'female')`, `bio`, `avatar_url`, `cover_url`, `followers_count (int default 0)`, `created_at`.
7. **`pet_health_records`** (Carteirinha privada do pet)
   - `id (uuid PK)`, `pet_id (FK -> pets)`, `record_type ('vaccine' | 'weight' | 'allergy' | 'note')`, `title`, `details`, `value_numeric (numeric, ex: peso em kg)`, `record_date (date)`, `next_due_date (date)`, `attachment_url`, `created_at`.
8. **`services`** (Serviços oferecidos por profissionais/empresas)
   - `id (uuid PK)`, `provider_id (FK -> providers)`, `category_id (FK -> categories)`, `name`, `description`, `price (numeric)`, `duration_minutes (int)`, `serves_at_home (bool)`, `is_active (bool default true)`, `created_at`.
9. **`provider_availability`** (Grade semanal de horários)
   - `id (uuid PK)`, `provider_id (FK -> providers)`, `staff_id (FK -> provider_staff, nullable)`, `day_of_week (0..6)`, `start_time (time)`, `end_time (time)`, `is_active (bool)`.
10. **`provider_blocks`** (Folgas e bloqueios pontuais)
    - `id (uuid PK)`, `provider_id (FK -> providers)`, `staff_id (FK -> provider_staff, nullable)`, `starts_at (timestamptz)`, `ends_at (timestamptz)`, `reason`.
11. **`appointments`** (Agendamentos)
    - `id (uuid PK)`, `tutor_id (FK -> profiles)`, `pet_id (FK -> pets)`, `provider_id (FK -> providers)`, `staff_id (FK -> provider_staff, nullable)`, `service_id (FK -> services)`, `starts_at (timestamptz)`, `ends_at (timestamptz)`, `status ('pending_confirmation' | 'confirmed' | 'completed' | 'cancelled')`, `price_total (numeric)`, `commission_percent (numeric)`, `commission_amount (numeric)`, `provider_amount (numeric)`, `payment_status ('unpaid' | 'pending' | 'paid' | 'refunded' | 'partial_refund')`, `notes`, `share_health_card (bool default false)`, `cancelled_by (uuid)`, `cancellation_reason`, `confirm_deadline_at (timestamptz)`, `created_at`.
    - **Regra anti-conflito no banco:** Constraint de exclusão (`EXCLUDE USING gist`) impedindo sobreposição de `[starts_at, ends_at)` para o mesmo `(provider_id, coalesce(staff_id, provider_id))` enquanto `status IN ('pending_confirmation', 'confirmed')`.
12. **`products`** (Produtos de empresas)
    - `id (uuid PK)`, `provider_id (FK -> providers)`, `category_id (FK -> categories)`, `name`, `description`, `price (numeric)`, `promo_price (numeric, nullable)`, `stock_qty (int default 0)`, `image_urls (text[])`, `is_active (bool default true)`, `rating_avg (numeric default 0)`, `rating_count (int default 0)`, `created_at`.
13. **`orders`** e **`order_items`** (Pedidos da loja — um pedido por empresa no checkout)
    - `orders`: `id`, `checkout_group_id (uuid)`, `tutor_id (FK -> profiles)`, `provider_id (FK -> providers)`, `delivery_method ('pickup' | 'local_delivery')`, `delivery_address (jsonb)`, `subtotal`, `delivery_fee`, `total_amount`, `commission_amount`, `provider_amount`, `status ('new' | 'preparing' | 'ready_or_shipped' | 'delivered' | 'cancelled')`, `payment_status`, `created_at`.
    - `order_items`: `id`, `order_id (FK -> orders)`, `product_id (FK -> products)`, `quantity`, `unit_price`, `commission_percent`.
14. **`payments`** (Transações Asaas e split)
    - `id (uuid PK)`, `payer_id (FK -> profiles)`, `reference_type ('appointment' | 'order_group')`, `reference_id (uuid)`, `gateway ('asaas')`, `gateway_payment_id`, `method ('pix' | 'credit_card')`, `amount_total`, `platform_fee`, `provider_net`, `status ('pending' | 'confirmed' | 'failed' | 'refunded')`, `pix_qr_code`, `pix_copy_paste`, `release_at (timestamptz)`, `released_at (timestamptz)`, `created_at`.
15. **`posts`**, **`post_likes`**, **`post_comments`**, **`post_saves`**, **`post_tags`** (Rede social: Feed + Reels)
    - `posts`: `id`, `author_user_id (FK -> profiles)`, `pet_id (FK -> pets, nullable)`, `provider_id (FK -> providers, nullable)`, `post_type ('feed' | 'reel')`, `caption`, `media_urls (text[])`, `media_type ('image' | 'video')`, `likes_count`, `comments_count`, `is_hidden (bool default false)`, `created_at`.
    - `post_tags`: vincula `post_id` a `service_id` ou `product_id` (marcação de serviços/produtos pela empresa).
16. **`stories`**
    - `id`, `author_user_id`, `pet_id (nullable)`, `provider_id (nullable)`, `media_url`, `media_type`, `expires_at (timestamptz — calculado pela regra de duração nas Configurações)`, `created_at`.
17. **`follows`**
    - `id`, `follower_user_id (FK -> profiles)`, `target_type ('pet' | 'provider')`, `target_id (uuid)`, `created_at` (unique em `follower_user_id, target_type, target_id`).
18. **`reviews`**
    - `id`, `author_id (FK -> profiles)`, `provider_id (FK -> providers)`, `appointment_id (FK -> appointments, nullable, unique)`, `order_id (FK -> orders, nullable)`, `product_id (FK -> products, nullable)`, `rating (1..5)`, `comment`, `provider_reply`, `replied_at`, `created_at`.
19. **`reports`** (Denúncias)
    - `id`, `reporter_id`, `target_type ('post' | 'comment' | 'pet' | 'provider')`, `target_id`, `reason`, `status ('open' | 'resolved' | 'dismissed')`, `admin_notes`, `created_at`.
20. **`notifications`**
    - `id`, `user_id (FK -> profiles)`, `title`, `body`, `link_url`, `is_read (bool default false)`, `created_at`.
21. **`home_banners`**
    - `id`, `title`, `subtitle`, `image_url`, `link_url`, `sort_order`, `is_active`, `created_at`.
22. **`platform_settings`** (Singleton — 1 linha com todas as regras configuráveis pelo Admin)
    - `id (int PK default 1)`, `platform_name`, `support_email`, `support_phone`, `instagram_url`, `facebook_url`, `default_search_radius_km`, `free_cancellation_hours`, `late_cancellation_refund_percent`, `provider_confirm_timeout_hours`, `payout_release_days`, `manual_provider_approval (bool)`, `story_duration_hours`, `caramelo_system_prompt`, `caramelo_welcome_message`, `terms_of_use`, `privacy_policy`, `updated_at`.

### 3.2 Regras de Segurança (RLS — Row Level Security)
Todas as tabelas terão RLS habilitado:
- **`profiles`**: leitura pública de nome/avatar; edição apenas pelo próprio `auth.uid()` (ou Admin).
- **`pets`**: leitura pública; criação/edição/exclusão apenas pelo `tutor_id = auth.uid()`.
- **`pet_health_records`**: leitura e escrita **exclusivas do tutor dono do pet** (e opcionalmente do profissional de um agendamento ativo onde `share_health_card = true`).
- **`providers` / `services` / `products`**: leitura pública apenas quando `approval_status = 'approved'` (e `is_active = true`); dono vê e edita o próprio registro; Admin vê e edita todos.
- **`appointments` / `orders` / `payments`**: leitura e ações restritas ao `tutor_id`, ao `provider.user_id` envolvido e ao Admin.
- **`posts` / `stories` / `reviews`**: leitura pública (ocultando `is_hidden = true` e stories expirados); escrita/exclusão apenas pelo autor; Admin pode moderar.
- **`platform_settings` / `home_banners` / `categories`**: leitura pública (apenas campos seguros); escrita **exclusiva de `is_admin = true`**.
- **Supabase Storage Buckets:** `avatars`, `pets`, `providers`, `products`, `social-media`, `banners` — todos com validação de tipo/tamanho e política de escrita apenas para usuário autenticado na própria pasta.

### 3.3 Índices de Performance
Índices criados desde o início em: `providers(approval_status, latitude, longitude)`, `services(provider_id, category_id, is_active)`, `appointments(provider_id, starts_at, status)`, `appointments(tutor_id, starts_at)`, `products(provider_id, category_id, is_active)`, `posts(created_at DESC)` e `posts(post_type, created_at DESC)`, `stories(expires_at)`, `notifications(user_id, is_read, created_at DESC)`.

---

## 4. Regras de Negócio Configuráveis pelo Admin (`/admin/configuracoes` e `/admin/categorias`)

Regra geral: **valor `0` = regra não se aplica**. Todo o sistema consulta o banco em tempo real (sem valores fixos no código).

1. **Comissão AXPET por categoria de serviço (%)** — editável em cada categoria de serviço (`0` = sem comissão).
2. **Comissão AXPET por categoria de produto (%)** — editável em cada categoria de produto (`0` = sem comissão).
3. **Prazo de cancelamento gratuito (horas)** — antecedência mínima antes do agendamento para cancelar com 100% de reembolso (`0` = sempre gratuito).
4. **Percentual de reembolso fora do prazo (%)** — quanto o tutor recebe se cancelar depois do prazo gratuito (`0` = sem reembolso fora do prazo; `100` = reembolso total).
5. **Tempo limite para profissional confirmar agendamento (horas)** — após esse prazo sem confirmação, cancela automaticamente (`0` = não cancela automaticamente).
6. **Prazo para liberação do repasse financeiro (dias)** — quantos dias após serviço concluído/pedido entregue o valor fica disponível (`0` = liberação imediata).
7. **Raio padrão de busca "perto de mim" (km)** — distância inicial aplicada na busca por proximidade (`0` = sem limite de distância).
8. **Aprovação manual de novos profissionais/empresas (liga/desliga)** — ligado: entram como `pending`; desligado: já entram `approved`.
9. **Duração dos stories (horas)** — padrão `24` (`0` = não expira automaticamente).
10. **Instruções e mensagem inicial do Caramelo IA** — prompt de comportamento, tom de voz, restrições veterinárias e saudação.
11. **Dados institucionais da plataforma** — nome, e-mail/telefone de contato, links de redes sociais, Termos de Uso e Política de Privacidade.

---

## 5. Dúvidas de Negócio (Para Aprovação Rápida)

Responda apenas aprovando ou ajustando os itens abaixo:

1. **Arte oficial do Caramelo IA:** A imagem do mascote ainda não está na pasta do projeto.
   - *Sugestão:* Você me envia ou salva a imagem na pasta do projeto e eu recorto o avatar transparente para o chat flutuante e telas vazias.
2. **Pagamento no agendamento durante a Prévia (12/12):** Na Prévia o agendamento precisa funcionar completo, mas o gateway de pagamento entra na etapa seguinte (até 20/12).
   - *Sugestão:* Na Prévia (12/12), o agendamento conclui normalmente sem cobrança online (exibindo "Pagamento online entra na próxima etapa"). Assim que integrarmos o Asaas (até 20/12), ativamos o pagamento PIX/Cartão com split no próprio fluxo.
3. **Dados de recebimento para Split (Asaas):** Para dividir o valor automaticamente, cada profissional/empresa precisa informar dados fiscais/bancários para gerar a subconta/carteira.
   - *Sugestão:* Coletar CPF/CNPJ e endereço já no cadastro e disponibilizar a aba "Dados de Recebimento" no Painel Financeiro para ativar o split.
4. **Escolha de funcionário em Empresas:** Quando uma clínica ou petshop tem vários funcionários, o tutor escolhe um específico ou pode deixar livre?
   - *Sugestão:* Permitir escolher um funcionário específico **ou** "Sem preferência (primeiro disponível)".
5. **Comissão em cancelamento fora do prazo:** Se o tutor cancelar fora do prazo gratuito (ex.: reembolso de 50%), a comissão da AXPET incide apenas sobre o valor que fica com o profissional?
   - *Sugestão:* Sim — a comissão incide sobre o valor líquido retido (não reembolsado), e o reembolso volta integral ao tutor.
6. **Carteirinha do Pet para o Veterinário:** A carteirinha é privada do tutor. Ele pode optar por compartilhá-la ao agendar uma consulta?
   - *Sugestão:* Privada por padrão, com uma caixinha opcional "Compartilhar carteirinha de saúde neste agendamento" no momento da reserva.
7. **Profissional autônomo vendendo produtos:** Confirmando — apenas contas do tipo **Empresa** podem cadastrar produtos e vender na loja?
   - *Sugestão:* Sim, exatamente como consta no documento de funcionalidades.
8. **Credenciais do Supabase:** Você já tem o projeto AXPET criado no Supabase (e conectado aqui) ou prefere que eu te guie para criar um agora na Etapa 1?
   - *Sugestão:* Na Etapa 1.1 verifico se já há projeto conectado no Supabase MCP; se não houver, te passo os 3 passos rápidos para criar e pegar as chaves.

---

## 6. Plano de Execução (Etapas e Subetapas)

### BLOCO A — PRÉVIA FUNCIONANDO (Meta: até 12/12/2026)

- **Etapa 1 — Fundação, Banco de Dados e Identidade Visual**
  - `1.1` Inicializar Git, Next.js 15, Tailwind, Lucide, fontes Baloo 2 e Nunito, tokens de cores AXPET e layout base (cabeçalho, rodapé e menu inferior mobile).
  - `1.2` Criar schema inicial do banco no Supabase (tabelas da Prévia, constraint anti-conflito de agenda, índices, RLS e buckets de Storage) + dados de teste reais (Tutora Camila + cachorro Thor, Petshop Patinhas Felizes, Passeador Rafael, categorias iniciais, banners e configurações padrão).
- **Etapa 2 — Autenticação e Perfis (3 tipos de conta)**
  - `2.1` Cadastro com e-mail/senha + login com Google + recuperação de senha.
  - `2.2` Onboarding por perfil: Tutor, Profissional autônomo e Empresa (CPF/CNPJ, endereço via CEP, categorias, fotos, respeitando regra de aprovação manual) + possibilidade de Tutor ativar perfil Profissional.
- **Etapa 3 — Perfil do Pet e Carteirinha**
  - `3.1` CRUD de pets do tutor (com upload e compressão de foto de perfil e capa).
  - `3.2` Página pública do pet (`/pet/[id]`) e Carteirinha de saúde privada (vacinas, peso, alergias, observações).
- **Etapa 4 — Painel do Profissional / Empresa e Página Pública**
  - `4.1` Painel do Profissional/Empresa: resumo, cadastro de serviços (preço, duração, domicílio), horários de atendimento, bloqueios/folgas e funcionários (para empresas).
  - `4.2` Página pública do profissional/empresa (`/profissional/[slug]`) com galeria, serviços, localização e botão Agendar.
- **Etapa 5 — Busca com Filtros, Mapa e Home Final**
  - `5.1` Busca de serviços (`/servicos`) com texto, categoria, distância ("perto de mim" usando raio da Config), preço, avaliação, domicílio, disponível hoje + visualização Lista e Mapa.
  - `5.2` Home AXPET (`/`) com visual final: banners dinâmicos do admin, atalhos das 5 áreas, serviços perto de você, prévia de produtos/feed, faixa Caramelo IA.
- **Etapa 6 — Agendamento Completo e Notificações**
  - `6.1` Fluxo de agendamento (`/agendar/[providerId]`): serviço → pet → funcionário → slots reais livres → confirmação com trava anti-conflito no banco.
  - `6.2` Agenda do Tutor (`/agenda`) e Agenda do Profissional (`/painel/agenda`) com transições de status, cancelamento respeitando regras da Config, notificações no sistema e e-mail.
- **Etapa 7 — Admin Básico e Configurações**
  - `7.1` Painel Admin: aprovação/recusa de profissionais e empresas, gestão de categorias (serviços/produtos + comissões) e gestão de banners da home.
  - `7.2` Página `/admin/configuracoes` salvando todas as regras no banco + revisão geral da **PRÉVIA (12/12)** e publicação na Vercel.

---

### BLOCO B — MVP COMPLETO (Meta: até 20/12/2026)

- **Etapa 8 — Pagamentos com Split (Asaas) e Financeiro**
  - `8.1` Integração Asaas (sandbox/produção): PIX (QR Code + copia e cola), Cartão de Crédito, split automático usando a comissão configurada por categoria e webhooks de confirmação.
  - `8.2` Pagamento integrado ao Agendamento + Painel Financeiro do profissional/empresa (vendas, a receber com prazo de liberação da Config, recebidos e cadastro de dados de recebimento).
- **Etapa 9 — E-commerce Pet (Loja, Carrinho e Pedidos)**
  - `9.1` Cadastro de produtos no Painel Empresa (fotos, preço, promoção, estoque, categoria, entrega local/retirada) + Vitrine geral (`/loja`), loja na página da empresa e página do produto.
  - `9.2` Carrinho multi-loja, Checkout com PIX/Cartão + Split, baixa de estoque segura, Meus Pedidos (Tutor) e Painel de Pedidos (Empresa).
- **Etapa 10 — Rede Social (Feed, Stories e Reels)**
  - `10.1` Feed com criação de postagens (em nome do pet ou empresa), marcação de serviços/produtos, curtir, comentar, salvar, seguir, denunciar e paginação/rolagem infinita.
  - `10.2` Stories (barra no topo com expiração pela Config) e Reels (vídeos verticais com rolagem infinita).
- **Etapa 11 — Avaliações**
  - `11.1` Avaliação (1 a 5 + comentário) liberada apenas após serviço concluído ou pedido entregue, resposta do profissional e atualização automática das médias e filtros.
- **Etapa 12 — Caramelo IA**
  - `12.1` Chat flutuante global com avatar do Caramelo, conectado à API do Gemini 2.5 Flash lendo o prompt das Configurações, com busca real de profissionais próximos e produtos da loja, e guarda-chuva de segurança veterinária.
- **Etapa 13 — Admin Completo, Relatórios e Entrega do MVP**
  - `13.1` Admin: gestão de usuários, moderação de denúncias, relatórios (usuários, agendamentos, vendas, comissões) e páginas públicas de Termos/Privacidade.
  - `13.2` Testes de regressão ponta a ponta (mobile + desktop), checagem de performance/console e publicação final do **MVP (20/12)** na Vercel.

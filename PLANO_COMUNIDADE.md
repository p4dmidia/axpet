# PLANO — COMUNIDADE PET (`/comunidade`) — AXPET

> **Objetivo:** Transformar o card **Comunidade Pet** em uma comunidade real no estilo grupo do Facebook, conectando tutores, profissionais e empresas para doações, pedidos de ajuda, achados e perdidos, anúncios, procuras e bate-papo, com regras de boa conduta e moderação do Admin.

---

## 1. Fluxo e Perfis de Usuário

| Perfil | O que pode ver e fazer em `/comunidade` |
|---|---|
| **Visitante (não logado)** | Vê a apresentação da Comunidade, contador de membros, **Regras de Boa Conduta** e prévia das publicações (ou tela fechada — ver Dúvida 2). Para participar, curtir, comentar ou publicar, é direcionado para `/entrar` ou `/cadastro`. |
| **Usuário logado (não membro ainda)** | Vê o card **"Participar da Comunidade Pet"**, lê e aceita as **Regras de Boa Conduta** (checkbox obrigatório) e clica em **Pedir para participar / Entrar**. |
| **Membro aprovado (Tutor ou Profissional/Empresa)** | Vê o feed completo da comunidade com filtros por tema e busca, publica novas postagens (texto + foto opcional + tema + cidade/contato opcional), curte, comenta, denuncia postagens fora das regras e pode editar/excluir as próprias postagens. |
| **Admin** | Modera tudo: aprova ou recusa pedidos de entrada (quando a aprovação manual estiver ligada), **fixa** comunicados no topo, **oculta/remove** postagens fora das regras, **silencia/remove** membros reincidentes e edita as **Regras de Boa Conduta** em `/admin/configuracoes`. |

---

## 2. Temas (Categorias) das Publicações da Comunidade
- **Doação / Adoção** (pets ou itens disponíveis para doação)
- **Pedido de Doação / Ajuda** (ração, remédios, lar temporário, vaquinha solidária)
- **Achados e Perdidos** (pet perdido ou encontrado na região)
- **Anúncio / Classificados** (acessórios, eventos pet, feiras de adoção)
- **Procura / Indicação** (procurando produto, serviço ou indicação)
- **Bate-papo & Dicas** (troca de experiências entre tutores e especialistas)

---

## 3. Estrutura do Banco de Dados (Supabase — SQL `SETUP_COMUNIDADE.sql`)

### 3.1. `community_members` (Membros da Comunidade)
- `id` (uuid PK)
- `user_id` (uuid UNIQUE FK → `profiles.id`)
- `status` (`'pending' | 'approved' | 'rejected' | 'banned'`)
- `accepted_rules_at` (timestamptz NOT NULL)
- `join_message` (text — mensagem opcional ao pedir entrada)
- `reviewed_by` (uuid FK → `profiles.id`), `reviewed_at` (timestamptz)
- `created_at` (timestamptz)

### 3.2. `community_posts` (Publicações da Comunidade)
- `id` (uuid PK)
- `author_id` (uuid FK → `profiles.id`)
- `author_provider_id` (uuid nullable FK → `providers.id` — exibe selo de empresa/profissional se aplicável)
- `topic` (`'donation' | 'help_request' | 'lost_found' | 'announcement' | 'looking_for' | 'chat'`)
- `title` (text NOT NULL)
- `content` (text NOT NULL)
- `image_url` (text nullable — reutiliza bucket `posts` já existente com compressão WebP)
- `city` (text DEFAULT '')
- `contact_info` (text DEFAULT '' — telefone/WhatsApp opcional para doações e achados/perdidos)
- `is_pinned` (boolean DEFAULT false — apenas Admin pode fixar)
- `status` (`'published' | 'hidden'` — publicação automática = `'published'`; Admin pode ocultar)
- `moderation_note` (text nullable — motivo quando ocultada pelo Admin)
- `likes_count` (int DEFAULT 0), `comments_count` (int DEFAULT 0)
- `created_at`, `updated_at`

### 3.3. `community_post_likes` e `community_comments`
- `community_post_likes`: `(post_id, user_id)` PK composta + trigger atualizando `likes_count`.
- `community_comments`: `id`, `post_id`, `author_id`, `content`, `created_at` + trigger atualizando `comments_count`.

### 3.4. `platform_settings` (Regras configuráveis — Regra de Ouro 2)
- `community_require_approval` (boolean DEFAULT `true` — se `true`, membro pede para participar e Admin aprova; se `false`, entrada automática ao aceitar as regras).
- `community_rules` (text — texto oficial das Regras de Boa Conduta editável pelo Admin).

### 3.5. Segurança (RLS)
- Somente membros com `status = 'approved'` (ou Admin) podem inserir em `community_posts`, `community_comments` e `community_post_likes`.
- Autor só edita/exclui suas próprias postagens e comentários; Admin pode moderar/ocultar/fixar qualquer post e gerenciar membros.

---

## 4. Telas e Integrações
1. **Home (`/`):** atualizar o card **Comunidade Pet** para apontar para `/comunidade` (e deixar o card **Petshops e Clínicas** claramente filtrado em `/servicos?tipo=company`).
2. **Comunidade Pet (`/comunidade`):**
   - Capa alegre da Comunidade + contador de membros + botão **Regras de Boa Conduta** (modal/card).
   - Fluxo de entrada: se não for membro, exibe card para aceitar as regras e clicar em **Pedir para participar** (mostrando status *Pendente de aprovação* se a aprovação manual estiver ligada).
   - Formulário recolhível **`+ Nova publicação`** (tema, título, texto, foto opcional comprimida, cidade e contato opcional).
   - Filtros por tema + busca por palavra-chave/cidade.
   - Feed da comunidade com selo de **Tutor** ou **Profissional/Empresa**, postagens fixadas no topo, curtir, comentar inline e **Denunciar** (integrado com a tabela `reports` do Admin!).
3. **Admin (`/admin/comunidade` + link no menu Admin + `/admin/configuracoes`):**
   - Aba **Pedidos de Entrada & Membros** (aprovar, recusar, banir/reativar).
   - Aba **Moderação de Postagens** (ocultar com motivo, restaurar, fixar/desafixar no topo, excluir).
   - Em `/admin/configuracoes`: chave **"Aprovar entrada na Comunidade manualmente"** + editor das **Regras de Boa Conduta**.

---

## 5. Plano de Execução em Etapas
- **Etapa 18.1 — Banco de Dados:** criar `supabase/SETUP_COMUNIDADE.sql` (tabelas, triggers de contadores, RLS, colunas em `platform_settings` e 3 publicações reais de teste) para você rodar no Supabase SQL Editor.
- **Etapa 18.2 — Comunidade Pet (`/comunidade`):** página completa estilo grupo do Facebook (entrada com aceite de regras, publicar com foto/tema, filtros, curtir, comentar, denunciar) + atualizar link na Home.
- **Etapa 18.3 — Moderação no Admin (`/admin/comunidade` e `/admin/configuracoes`):** aprovar/gerenciar membros, moderar/fixar/ocultar postagens e editar regras de boa conduta.

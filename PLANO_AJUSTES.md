# PLANO DE AJUSTES PÓS-REUNIÃO — AXPET

> **Criado em:** 11/12/2026
> **Regra de execução:** 1 etapa por vez, dados 100% reais no Supabase (sem `localStorage`), validação completa + commit/push após aprovação de cada etapa.

---

## Parecer Técnico sobre o Ajuste 1 (Unificação + CNPJ/CNAE)

1. **Unificar "Profissional" e "Empresa" no cadastro?**
   - **Sim, faz total sentido.** Reduz atrito na tela `/cadastro`, que passa a ter apenas **2 perfis**: **Tutor** e **Profissional / Empresa**. Dentro de Profissional / Empresa, o usuário escolhe se atua com **CPF** ou **CNPJ**.
   - Internamente no banco mantemos `type = 'professional'` (CPF) e `type = 'company'` (CNPJ), preservando a regra de negócio de que **apenas CNPJ** vende produtos na loja e cadastra equipe.
2. **Validação de CNPJ + Cartão CNPJ + conferência de CNAE faz sentido?**
   - **Sim, faz muito sentido jurídico e antifraude** para um marketplace intermediador (evita CNPJs inativos/baixados ou empresas de ramo incompatível).
   - **Melhor arquitetura (nível fintech, gratuita e anti-adulteração):**
     - **Validação matemática** dos dígitos verificadores de CPF/CNPJ no front e no servidor.
     - **Consulta automática em tempo real na Receita Federal** via **BrasilAPI** (`brasilapi.com.br/api/cnpj/v1/{cnpj}` — pública e gratuita): verifica se a situação cadastral está **ATIVA**, puxa a Razão Social e confere o **CNAE principal e secundários** contra uma lista de **CNAEs Pet permitidos** (configurável pelo Admin em `/admin/configuracoes`!).
     - **Upload obrigatório do Cartão CNPJ** (PDF ou imagem, salvo no bucket privado `provider-docs`), exibido na tela `/admin/aprovacoes` junto ao resultado da conferência automática de CNAE para decisão final do Admin.

---

## Alterações de Banco de Dados (1 único SQL para todos os 4 ajustes)

Arquivo que será criado na Etapa 14: `supabase/SETUP_AJUSTES_FASE2.sql`:
1. **`providers`:** novos campos `cnpj_card_url (text)`, `cnae_primary (text)`, `cnae_primary_desc (text)`, `cnae_secondary (jsonb)`, `cnae_verified (boolean default false)`, `cnpj_status (text)` (ex.: `ATIVA`).
2. **`platform_settings`:** novo campo `allowed_pet_cnaes (text)` com os códigos CNAE pet padrão editáveis pelo Admin (ex.: `7500100,9609208,4789004,9609207,4729699`).
3. **`pets`:** novo campo `health_notes (text default '')` (informações relevantes para especialistas).
4. **`pet_health_records`:**
   - Expandir `CHECK` de `record_type` para aceitar: `'vaccine'`, `'dewormer'`, `'medication'`, `'procedure'`, `'exam'`, `'weight'`, `'allergy'`, `'note'`.
   - Novos campos de autoria/rastreabilidade: `added_by_user_id (uuid)`, `added_by_provider_id (uuid FK -> providers)`, `appointment_id (uuid FK -> appointments)`.
   - Nova política RLS: profissional com agendamento `confirmed` ou `completed` daquele pet pode **inserir** novos registros no prontuário (mas nunca apagar/editar registros do tutor ou de outros profissionais).
5. **Storage:** novos buckets `provider-docs` (Cartão CNPJ — PDF/imagem) e `pet-docs` (Exames e laudos do pet — PDF/imagem), com políticas restritas.

---

## Dúvidas Rápidas (Para Aprovação antes de codar)

1. **Quando o CNAE do CNPJ não estiver na lista padrão de CNAEs Pet (APROVADO COM AJUSTE DO DONO DO PRODUTO):**
   - *Regra definida:* **Travar o cadastro na própria tela** (não criar usuário nem registrar no banco), destacar o campo CNPJ em vermelho e exibir mensagem clara explicando o CNAE divergente para que a pessoa corrija o CNPJ ou envie o documento correto.
2. **Cartão CNPJ — quem pode visualizar o documento enviado?**
   - *Sugestão:* Somente o próprio profissional/empresa e o **Admin** (nunca público na página da empresa).
3. **Profissional adicionando remédios/procedimentos na ficha do pet:**
   - *Sugestão:* Permitir que o profissional adicione registros diretamente no cartão do agendamento em `/painel/agenda` (para agendamentos `confirmed` ou `completed`), exibindo na carteirinha do tutor o selo **"Adicionado por [Nome da Clínica/Profissional]"**.

---

## Etapas de Execução (1 por vez, com teste e commit/push)

- **Etapa 14 — Ajuste 1: Cadastro Unificado (Tutor vs Profissional/Empresa) + Validação CPF/CNPJ + BrasilAPI/CNAE + Upload Cartão CNPJ**
  - `14.1` Criar `supabase/SETUP_AJUSTES_FASE2.sql` (cobrindo banco dos Ajustes 1 e 4 de uma só vez).
  - `14.2` Unificar tela `/cadastro` (2 cartões: Tutor | Profissional/Empresa com seletor CPF/CNPJ), criar API `/api/cnpj/[cnpj]` (consulta BrasilAPI + checagem de situação ATIVA e CNAEs configuráveis), adicionar upload de Cartão CNPJ e exibir conferência/anexo em `/admin/aprovacoes` + lista de CNAEs editável em `/admin/configuracoes`.
- **Etapa 15 — Ajuste 2: Filtros Internos em Serviços e Produtos no Painel**
  - `15.1` Adicionar busca por texto, filtro por categoria e filtro por status em `/painel/servicos` e `/painel/produtos` (incluindo filtro "Sem estoque" em produtos).
- **Etapa 16 — Ajuste 3: Intervalo de Almoço (2 Turnos) em Horários**
  - `16.1` Atualizar `/painel/horarios` com checkbox *"Fecha para o almoço?"* no topo (alternando entre 1 intervalo ou 2 intervalos por dia), validar sobreposição entre turnos, salvar múltiplas janelas em `provider_availability` e exibir os 2 turnos agrupados na página pública `/profissional/[slug]`.
- **Etapa 17 — Ajuste 4: Prontuário Completo do Pet (Nascimento Obrigatório, Vermífugo, Exames/PDF e Registro pelo Profissional)**
  - `17.1` Tornar `birth_date` obrigatório no cadastro/edição do pet + campo de informações relevantes para especialistas (`health_notes`).
  - `17.2` Expandir Carteirinha/Prontuário com **Vermífugo, Remédios, Procedimentos e Exames (com upload de PDF/imagem)** + liberar lançamento de procedimentos/remédios pelo profissional em `/painel/agenda` com rastreabilidade de autoria e proteção RLS.

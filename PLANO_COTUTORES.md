# PLANO — CO-TUTORES DO PET (Etapa 19) — AXPET

> **Objetivo:** Permitir que um mesmo pet tenha mais de um tutor responsável (ex.: cônjuge ou familiar), onde o tutor que cadastrou o pet convida outro perfil de tutor cadastrado na AXPET para compartilhar a gestão da rede social, carteirinha e agendamentos do animal.

---

## 1. Papéis e Permissões

| Ação | Tutor Principal (criador) | Co-tutor (aceito) |
|---|:---:|:---:|
| Ver o pet em **Meus Pets** (`/perfil/pets`) | Sim | Sim (com selo "Co-tutor") |
| Editar foto, capa, bio e observações de saúde do pet | Sim | Sim |
| Postar no **Feed / Stories / Reels** em nome do pet (`/postar`) | Sim | Sim |
| Ver e adicionar registros na **Carteirinha / Prontuário** | Sim | Sim |
| Agendar serviços para o pet (`/agendar/[providerId]`) | Sim | Sim |
| Convidar ou remover co-tutores | Sim | Não (pode apenas sair) |
| Excluir o pet definitivamente | Sim | Não |

---

## 2. Fluxo do Usuário
1. O **Tutor Principal** abre `/perfil/pets/[id]/editar` (ou botão **"Gerenciar tutores"** em `/perfil/pets`) e digita o **e-mail** do cônjuge/familiar já cadastrado na AXPET.
2. O sistema valida (no servidor, sem expor dados de terceiros) se existe um tutor cadastrado com esse e-mail e cria um convite pendente em `pet_tutors`, enviando uma **notificação no sininho** (`/notificacoes`) para o convidado.
3. O convidado vê o convite no topo de **`/perfil/pets`** (com botão **Aceitar** ou **Recusar**).
4. Ao aceitar:
   - O pet aparece imediatamente na lista **Meus Pets** dos dois tutores;
   - O perfil público `/pet/[id]` mostra todos os tutores (ex.: *Tutores: Camila Souza e João Silva*);
   - Ambos passam a selecionar o pet livremente em `/postar` (Feed/Stories/Reels), `/perfil/pets/[id]/carteirinha` e `/agendar/[providerId]`.

---

## 3. Estrutura do Banco de Dados (`supabase/SETUP_COTUTORES.sql`)
- Nova tabela `public.pet_tutors`:
  - `id` (uuid PK)
  - `pet_id` (uuid FK → `pets.id` ON DELETE CASCADE)
  - `tutor_id` (uuid FK → `profiles.id` ON DELETE CASCADE)
  - `invited_by` (uuid FK → `profiles.id` ON DELETE SET NULL)
  - `status` (`'pending' | 'accepted' | 'declined'`)
  - `created_at`, `responded_at`
  - `UNIQUE (pet_id, tutor_id)`
- Nova função SQL `public.is_pet_guardian(p_pet_id uuid, p_user_id uuid)` → `true` para Tutor Principal ou Co-tutor aceito.
- Atualização das políticas **RLS** de `pets`, `pet_health_records`, `posts`, `stories` e `appointments` para reconhecer co-tutores aceitos (mantendo exclusão do pet exclusiva do Tutor Principal).
- Nova coluna em `platform_settings`: `max_pet_cotutors int NOT NULL DEFAULT 3` (`0` = ilimitado).

---

## 4. Telas e Rotas Envolvidas
- `POST /api/pets/[id]/tutors` — convidar co-tutor por e-mail (valida limite da Config, evita duplicidade, gera notificação).
- `PATCH /api/pets/[id]/tutors/[inviteId]` — aceitar ou recusar convite (convidado).
- `DELETE /api/pets/[id]/tutors/[inviteId]` — remover co-tutor (tutor principal) ou sair (co-tutor).
- `src/app/perfil/pets/page.tsx` — mostra banner de convites recebidos + lista unificada de pets próprios e compartilhados.
- `src/app/perfil/pets/[id]/editar/page.tsx` + componente `PetCoTutorsManager` — gerenciar co-tutores do pet.
- `src/app/pet/[id]/page.tsx` — exibe *"Tutores: Nome 1 e Nome 2"* e libera botões de gestão para ambos.
- `src/app/postar/page.tsx`, `src/app/perfil/pets/[id]/carteirinha/page.tsx`, `src/app/agendar/[providerId]/page.tsx` e `GET /api/pets/[id]/records/[recordId]/attachment` — carregam pets onde o usuário é Tutor Principal **ou** Co-tutor aceito.

---

## 5. Etapas de Execução
- **Etapa 19.1:** SQL `SETUP_COTUTORES.sql` (tabela `pet_tutors`, função `is_pet_guardian`, atualização de RLS e `max_pet_cotutors`).
- **Etapa 19.2:** API de convite/aceite/remoção + interface em `/perfil/pets` e `/perfil/pets/[id]/editar` + notificação no sininho.
- **Etapa 19.3:** Liberação do co-tutor na rede social (`/postar`), página pública (`/pet/[id]`), carteirinha/anexos e agendamentos (`/agendar`).

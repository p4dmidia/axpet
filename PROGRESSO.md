# PROGRESSO — AXPET (Rede Social Pet)

> **Última atualização:** 16/12/2026 — **Etapa C.13 concluída (Build Cloudflare 100% verde)! Pronto para a Etapa C.14 (Chaves de Produção)**
> **Metas:** Prévia funcionando até **12/12/2026** | MVP completo até **20/12/2026**

## Legenda
- `[x]` Concluído e aprovado
- `[~]` Em andamento / aguardando aprovação
- `[ ]` Pendente

---

## FASE 0 — Planejamento
- `[x]` **0.1** Levantamento de perfis, telas, banco de dados, regras configuráveis, dúvidas e plano de execução (`PLANO.md` e `PROGRESSO.md`) — *Aprovado em 05/12/2026*

---

## BLOCO A — PRÉVIA FUNCIONANDO (Meta: até 12/12/2026)

### Etapa 1 — Fundação, Banco de Dados e Identidade Visual
- `[x]` **1.1** Setup do projeto (Git, Next.js 15, Tailwind, Lucide, fontes, paleta AXPET, layout base mobile-first) — *Aprovado e commitado*
- `[x]` **1.2** Banco de dados no Supabase (schema da Prévia, constraint anti-conflito, índices, RLS, buckets Storage e dados de teste reais) — *Aprovado e commitado*

### Etapa 2 — Autenticação e Perfis (3 tipos de conta)
- `[x]` **2.1** Cadastro e login (e-mail/senha + Google) e recuperação de senha — *Aprovado e commitado*
- `[x]` **2.2** Onboarding de Tutor, Profissional e Empresa + perfil híbrido e status de aprovação — *Aprovado e commitado*

### Etapa 3 — Perfil do Pet e Carteirinha
- `[x]` **3.1** Cadastro e edição de pets com upload comprimido de foto e capa — *Aprovado e commitado*
- `[x]` **3.2** Página pública do pet e Carteirinha privada de saúde (vacinas, peso, alergias) — *Aprovado e commitado*

### Etapa 4 — Painel do Profissional / Empresa e Página Pública
- `[x]` **4.1** Painel (resumo, serviços, horários de atendimento, bloqueios e equipe/funcionários) — *Aprovado e commitado*
- `[x]` **4.2** Página pública do profissional/empresa (`/profissional/[slug]`) — *Aprovado e commitado*

### Etapa 5 — Busca com Filtros, Mapa e Home Final
- `[x]` **5.1** Busca de serviços com filtros completos + visualização Lista e Mapa — *Aprovado e commitado*
- `[x]` **5.2** Home AXPET com visual final, banners do admin, atalhos das 5 áreas e destaques reais — *Aprovado e commitado*

### Etapa 6 — Agendamento Completo e Notificações
- `[x]` **6.1** Fluxo de agendamento (serviço → pet → funcionário → horário livre → confirmação) — *Aprovado e commitado*
- `[x]` **6.2** Agenda do Tutor e Agenda do Profissional, cancelamento pela Config, notificações e e-mail — *Aprovado e commitado*

### Etapa 7 — Admin Básico e Configurações (Entrega da Prévia 12/12)
- `[x]` **7.1** Admin: aprovações de cadastros, categorias (serviços/produtos + comissões) e banners da home — *Aprovado e commitado*
- `[x]` **7.2** Página Configurações do Admin + revisão geral — *Aprovado e commitado (PRÉVIA 12/12 concluída!)*

---

## BLOCO B — MVP COMPLETO (Meta: até 20/12/2026)

### Etapa 8 — Pagamentos com Split (Asaas) e Financeiro
- `[x]` **8.1** Integração Asaas (PIX, cartão, split automático pela comissão da Config e webhooks) — *Aprovado e commitado*
- `[x]` **8.2** Pagamento no Agendamento + Painel Financeiro e dados de recebimento — *Aprovado e commitado*

### Etapa 9 — E-commerce Pet (Loja, Carrinho e Pedidos)
- `[x]` **9.1** Cadastro de produtos (Empresa) + Vitrine geral, loja da empresa e página do produto — *Aprovado e commitado*
- `[x]` **9.2** Carrinho multi-loja, Checkout com split, baixa de estoque, Meus Pedidos e Painel de Pedidos — *Aprovado e commitado*

### Etapa 10 — Rede Social (Feed, Stories e Reels)
- `[x]` **10.1** Feed completo (postar como pet/empresa, marcar serviços/produtos, curtir, comentar, salvar, seguir, denunciar) — *Aprovado e commitado*
- `[x]` **10.2** Stories (duração pela Config) e Reels (vídeos verticais com rolagem infinita) — *Aprovado e commitado*

### Etapa 11 — Avaliações
- `[x]` **11.1** Avaliações 1–5 pós-serviço/pedido, resposta do profissional e atualização das médias — *Aprovado e commitado*

### Etapa 12 — Caramelo IA
- `[x]` **12.1** Chat flutuante global (Gemini 2.5 Flash), prompt das Configurações, busca real de serviços/produtos e regra de segurança veterinária — *Aprovado e commitado*

### Etapa 13 — Admin Completo, Relatórios e Entrega do MVP (20/12)
- `[x]` **13.1** Admin: usuários, moderação de denúncias, relatórios e páginas Termos/Privacidade — *Aprovado e commitado*
- `[x]` **13.2** Regressão completa (mobile + desktop), checagem final e entrega do MVP — *Aprovado e publicado no GitHub (pronto para Deploy na Vercel)*

---

## AJUSTES PÓS-REUNIÃO (Ver `PLANO_AJUSTES.md`)

### Etapa 14 — Ajuste 1: Cadastro Unificado + Validação CNPJ/CNAE (Receita Federal)
- `[x]` **14.1** SQL de evolução do banco (`SETUP_AJUSTES_FASE2.sql`) — *Executado no Supabase*
- `[x]` **14.2** Cadastro unificado (Tutor vs Profissional/Empresa CPF/CNPJ), consulta CNPJ/CNAE em tempo real com autopreenchimento e conferência no Admin — *Aprovado e commitado*

### Etapa 15 — Ajuste 2: Filtros Internos no Painel (Serviços e Produtos)
- `[x]` **15.1** Busca e filtros por categoria/status em `/painel/servicos` e `/painel/produtos` — *Aprovado e commitado*

### Etapa 16 — Ajuste 3: Intervalo de Almoço (2 Turnos) em Horários
- `[x]` **16.1** Checkbox "Fecha para almoço" (1 ou 2 turnos/dia) em `/painel/horarios` e exibição na página pública — *Aprovado e commitado*

### Etapa 17 — Ajuste 4: Prontuário Completo do Pet (Tutor + Profissional)
- `[x]` **17.1** Data de nascimento obrigatória + informações relevantes para especialistas no cadastro do pet — *Aprovado e commitado*
- `[x]` **17.2** Vermífugo, remédios, procedimentos, anexo de exames (PDF/imagem) e lançamento pelo profissional em `/painel/agenda` — *Aprovado e commitado*

### Etapa 18 — Comunidade Pet (`/comunidade` + Moderação Admin)
- `[x]` **18.1** SQL da Comunidade Pet (`SETUP_COMUNIDADE.sql`) — *Executado no Supabase*
- `[x]` **18.2** Página `/comunidade` (entrada com aceite de regras, postagens por tema, foto, curtir, comentar, denunciar) + link na Home — *Concluído*
- `[x]` **18.3** Painel de Moderação no Admin (`/admin/comunidade`) e Regras de Boa Conduta em `/admin/configuracoes` — *Aprovado e commitado*

### Etapa 19 — Co-tutores do Pet (Ver `PLANO_COTUTORES.md`)
- `[x]` **19.1** SQL de Co-tutores (`SETUP_COTUTORES.sql`) — *Executado no Supabase*
- `[x]` **19.2** Convite, aceite e gestão de co-tutores em `/perfil/pets` e `/perfil/pets/[id]/editar` — *Aprovado e commitado*
- `[x]` **19.3** Permissões do co-tutor na rede social, página pública, carteirinha e agendamentos — *Aprovado e commitado*

---

## BLOCO C — EXPANSÃO DO ECOSSISTEMA AXPET (Meta: 20/12/2026)

### Etapa C.1 — Geolocalização + Links TelePet e Revista Online
- `[x]` **C.1.1** Links editáveis da TelePet e Revista Online no Admin, menu, Home e Comunidade — *Aprovado e commitado*
- `[x]` **C.1.2** Geolocalização em tempo real com distância em km e recomendação de locais próximos — *Aprovado e commitado*

### Etapa C.2 — Fale Conosco + Central de Ajuda + Tour Guiado
- `[x]` **C.2.1** Fale Conosco com sugestões + gestão/resposta no Admin — *Aprovado e commitado*
- `[x]` **C.2.2** Central de Ajuda por perfil + Tour interativo guiado por perfil — *Aprovado e commitado*

### Etapa C.3 — Taxas do Ecossistema + Registro de Divisão de Vendas (3.1)
- `[x]` **C.3.1** SQL (`sale_splits` + taxas Pix 0,99%, Cartão 4,99%, Boleto 3,99%, Ecossistema 10%) e Configurações — *Aprovado e commitado*
- `[x]` **C.3.2** Motor de divisão em vendas/agendamentos/boleto + teste real centavo por centavo — *Aprovado e commitado*

### Etapa C.4 — Programa de Parceiros "Exército AXPet" (Parte 1)
- `[x]` **C.4.1** SQL (`partner_plans`, `partners`, `partner_commissions`, `partner_materials`) — *Aprovado e commitado*
- `[x]` **C.4.2** Página pública `/parceiros`, cadastro, planos pagos (Asaas/Sandbox), aprovação Admin, link/cupom e cookie de indicação — *Aprovado e commitado*

### Etapa C.5 — Programa de Parceiros: Comissões MMN 3 Níveis e Painéis (Parte 2)
- `[x]` **C.5.1** Motor de comissões (3% / 2% / 1% + níveis 2 e 3 em 0%, trava ≤ 10%, inativo, estorno) — *Aprovado e commitado*
- `[x]` **C.5.2** Painel do Parceiro (árvore 3 níveis) + Comissões a Pagar no Admin + teste real de contas — *Aprovado e commitado*

### Etapa C.6 — Eventos e Ingressos (Comunidade Pet)
- `[x]` **C.6.1** SQL + cadastro de promotor/evento + aprovação/recusa no Admin — *Aprovado e commitado*
- `[x]` **C.6.2** Compra com taxa (somar/descontar), Meus Ingressos com QR Code, Check-in e teste real de contas — *Aprovado e commitado*

### Etapa C.7 — Assinaturas e Compras Recorrentes (Marketplace)
- `[x]` **C.7.1** SQL + configuração de assinatura por produto (15/30/45/60 dias e desconto) — *Aprovado e commitado*
- `[x]` **C.7.2** Checkout recorrente (Asaas/Sandbox), "Minhas Assinaturas" e geração automática de pedidos — *Aprovado e commitado*

### Etapa C.8 — Clube de Descontos, Pontos, Cashback e Cachiblack
- `[x]` **C.8.1** SQL (`club_memberships`, `loyalty_wallets`, `loyalty_transactions`) — *Aprovado e commitado*
- `[x]` **C.8.2** Clube no Admin, escolha por empresa, Cachiblack, "Minha Carteira", checkout e teste real de contas — *Aprovado e commitado*

### Etapa C.9 — Anúncios e Destaques por Créditos
- `[x]` **C.9.1** SQL + gestão de espaços e pacotes de créditos no Admin — *Aprovado e commitado*
- `[x]` **C.9.2** Compra/uso de créditos no Painel da Empresa + destaques na Home, Busca e Loja — *Aprovado e commitado*

### Etapa C.10 — Frete Próprio + Entrega Rápida (Uber/99)
- `[x]` **C.10.1** Regras de frete próprio por empresa + opção Entrega Rápida preparada no checkout — *Aprovado e commitado*

### Etapa C.11 — Caramelo IA para Usuários + Base de Conhecimento
- `[x]` **C.11.1** SQL + Base de conhecimento editável no Admin (texto, `.txt` e `.pdf`) — *Aprovado e commitado*
- `[x]` **C.11.2** Motor evoluído (serviços, produtos, eventos, FAQ, base de conhecimento e TelePet em sintomas) — *Aprovado e commitado*

### Etapa C.12 — Caramelo Admin
- `[x]` **C.12.1** SQL + consultas whitelist somente-leitura + travas de segurança obrigatórias — *Aprovado e commitado*
- `[x]` **C.12.2** Chat exclusivo no Admin com regras visíveis e histórico salvo no banco — *Aprovado e commitado*

### Etapa C.13 — Teste Geral Ponta a Ponta (Mobile + Desktop)
- `[x]` **C.13.1** Regressão completa de tudo (antigo + novo), `tsc`, `eslint` e build Cloudflare — *Build `.open-next/worker.js` gerado com 0 erros*

### Etapa C.14 — Virada para Produção com Chaves Reais
- `[ ]` **C.14.1** Configurar chaves finais (Asaas, IA, Google Login, Resend), validar e publicar em produção

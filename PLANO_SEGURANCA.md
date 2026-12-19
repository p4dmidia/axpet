# Plano de Segurança AXPET — Mapeamento Completo (Etapa 1)

> **Branch:** `seguranca-auditoria` | **Total de ocorrências mapeadas:** 243 (acessos diretos + joins nas 11 tabelas sensíveis)

## Resumo Estratégico para Etapas 2 e 3

- **Gravações diretas feitas pelo navegador (Cliente):** 21 ocorrência(s) — serão verificadas uma a uma na Etapa 3 antes de ativar triggers.
- **Leituras com cliente comum acessando colunas sensíveis (`email`, `phone`, `document_number`, `asaas_wallet_id`, `ad_credits_balance`, `rejection_reason` ou `*`):** 27 ocorrência(s) — serão migradas/ajustadas na Etapa 2.

### Pontos Críticos — Gravações Diretas no Navegador (Cliente)

| Arquivo | Linha | Tabela | Operação | Colunas |
|---|---:|---|---|---|
| `src/components/admin/AdminEventsClient.tsx` | 74 | `notifications` | Grava (insert) | `user_id, title, aprovado` |
| `src/components/admin/AdminPartnersClient.tsx` | 152 | `partners` | Grava (update) | `status, rejection_reason, updated_at` |
| `src/components/admin/AdminPartnersClient.tsx` | 179 | `notifications` | Grava (insert) | `user_id, title, body, link_url` |
| `src/components/admin/AdminPartnersClient.tsx` | 341 | `notifications` | Grava (insert) | `user_id, title, body` |
| `src/components/admin/ApprovalsManager.tsx` | 89 | `providers` | Grava (update) | `approval_status, rejection_reason, null, updated_at` |
| `src/components/admin/ApprovalsManager.tsx` | 124 | `notifications` | Grava (insert) | `user_id` |
| `src/components/admin/CommunityModerationManager.tsx` | 118 | `notifications` | Grava (insert) | `user_id, title, body, link_url` |
| `src/components/admin/SupportManager.tsx` | 90 | `notifications` | Grava (insert) | `user_id, title` |
| `src/components/admin/UsersManager.tsx` | 51 | `profiles` | Grava (update) | `is_blocked` |
| `src/components/admin/UsersManager.tsx` | 72 | `profiles` | Grava (update) | `is_admin` |
| `src/components/auth/RegisterFlow.tsx` | 288 | `profiles` | Grava (update) | `full_name, phone, updated_at` |
| `src/components/notifications/NotificationsList.tsx` | 36 | `notifications` | Grava (update) | `is_read` |
| `src/components/notifications/NotificationsList.tsx` | 51 | `notifications` | Grava (update) | `is_read` |
| `src/components/panel/FinancialDashboard.tsx` | 72 | `providers` | Grava (update) | `asaas_wallet_id, updated_at` |
| `src/components/panel/ProviderOrdersManager.tsx` | 42 | `orders` | Grava (update) | `status, updated_at` |
| `src/components/panel/ProviderOrdersManager.tsx` | 48 | `notifications` | Grava (insert) | `user_id, title, atualizado` |
| `src/components/panel/ProviderProfileEditor.tsx` | 123 | `providers` | Grava (update) | `updated_at` |
| `src/components/panel/ProviderProfileEditor.tsx` | 165 | `providers` | Grava (update) | `gallery_urls, updated_at` |
| `src/components/panel/ProviderProfileEditor.tsx` | 218 | `providers` | Grava (update) | `(ver código)` |
| `src/components/profile/ProfileEditor.tsx` | 42 | `profiles` | Grava (update) | `full_name, phone, updated_at` |
| `src/components/shop/MySubscriptionsClient.tsx` | 58 | `product_subscriptions` | Grava (update) | `updated_at` |

### Pontos Críticos — Leituras de Colunas Sensíveis com Cliente Comum

| Arquivo | Linha | Tabela | Ambiente | Cliente | Colunas |
|---|---:|---|---|---|---|
| `src/app/admin/aprovacoes/page.tsx` | 19 | `providers` | Servidor | Comum (session) | `id, user_id, type, business_name, slug, document_type, document_number, cnpj_card_path, cnae_primary, cnae_primary_desc, cnae_verified, cnpj_status, description, phone, address_city, address_state, approval_status, rejection_reason, created_at` |
| `src/app/admin/comunidade/page.tsx` | 22 | `profiles (join em community_members)` | Servidor | Comum (session) | `full_name, email` |
| `src/app/admin/comunidade/page.tsx` | 29 | `profiles (join em community_posts)` | Servidor | Comum (session) | `full_name, email` |
| `src/app/admin/parceiros/page.tsx` | 32 | `profiles (join em partners)` | Servidor | Comum (session) | `full_name, email` |
| `src/app/admin/usuarios/page.tsx` | 19 | `profiles` | Servidor | Comum (session) | `id, full_name, email, phone, is_tutor, is_provider, is_admin, is_blocked, created_at` |
| `src/app/api/ads/campaigns/create/route.ts` | 50 | `providers` | Servidor | Comum (session) | `id, business_name, ad_credits_balance, is_featured_until` |
| `src/app/api/ads/credits/buy/route.ts` | 39 | `providers` | Servidor | Comum (session) | `id, business_name, ad_credits_balance` |
| `src/app/api/ads/credits/buy/route.ts` | 50 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/api/club/subscribe/route.ts` | 40 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/api/events/tickets/purchase/route.ts` | 75 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/api/orders/checkout/route.ts` | 99 | `providers (join em products)` | Servidor | Comum (session) | `id, user_id, business_name, address_zip, offers_pickup, offers_local_delivery, local_delivery_fee, free_shipping_min_order, offers_express_delivery, express_delivery_fee, asaas_wallet_id, loyalty_mode, cashback_percent, points_per_brl, club_discount_percent` |
| `src/app/api/orders/checkout/route.ts` | 249 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/api/partners/apply/route.ts` | 128 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 99 | `providers` | Servidor | Comum (session) | `id, ad_credits_balance` |
| `src/app/api/payments/create/route.ts` | 61 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/api/payments/create/route.ts` | 97 | `providers (join em appointments)` | Servidor | Comum (session) | `business_name, asaas_wallet_id` |
| `src/app/api/payments/webhook/route.ts` | 139 | `providers` | Servidor | Comum (session) | `id, ad_credits_balance` |
| `src/app/api/pets/[id]/tutors/route.ts` | 80 | `profiles` | Servidor | Comum (session) | `id, full_name, email` |
| `src/app/api/subscriptions/create/route.ts` | 73 | `providers (join em products)` | Servidor | Comum (session) | `id, user_id, business_name, offers_pickup, offers_local_delivery, local_delivery_fee, asaas_wallet_id` |
| `src/app/api/subscriptions/create/route.ts` | 88 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/comunidade/eventos/[slug]/page.tsx` | 51 | `profiles` | Servidor | Comum (session) | `full_name, email` |
| `src/app/painel/agenda/page.tsx` | 19 | `profiles (join em appointments)` | Servidor | Comum (session) | `full_name, phone` |
| `src/app/painel/anuncios/page.tsx` | 32 | `providers` | Servidor | Comum (session) | `ad_credits_balance` |
| `src/app/painel/financeiro/page.tsx` | 33 | `providers` | Servidor | Comum (session) | `asaas_wallet_id` |
| `src/app/perfil/pets/[id]/editar/page.tsx` | 45 | `profiles (join em pet_tutors)` | Servidor | Comum (session) | `full_name, email` |
| `src/lib/auth.ts` | 56 | `profiles` | Servidor | Comum (session) | `id, full_name, email, phone, avatar_url, is_tutor, is_provider, is_admin, is_blocked` |
| `src/lib/auth.ts` | 63 | `providers` | Servidor | Comum (session) | `id, type, business_name, slug, approval_status, rejection_reason` |

## Tabela Completa de Acessos e Joins (11 Tabelas)

| Arquivo | Linha | Tabela | Lê ou Grava | Colunas | Ambiente | Cliente |
|---|---:|---|---|---|---|---|
| `src/app/admin/anuncios/page.tsx` | 28 | `providers (join em ad_campaigns)` | Lê (join) | `business_name` | Servidor | Comum (session) |
| `src/app/admin/aprovacoes/page.tsx` | 19 | `providers` | Lê (select) | `id, user_id, type, business_name, slug, document_type, document_number, cnpj_card_path, cnae_primary, cnae_primary_desc, cnae_verified, cnpj` | Servidor | Comum (session) |
| `src/app/admin/comunidade/page.tsx` | 22 | `profiles (join em community_members)` | Lê (join) | `full_name, email` | Servidor | Comum (session) |
| `src/app/admin/comunidade/page.tsx` | 29 | `profiles (join em community_posts)` | Lê (join) | `full_name, email` | Servidor | Comum (session) |
| `src/app/admin/denuncias/page.tsx` | 19 | `profiles (join em reports)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/admin/layout.tsx` | 23 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/layout.tsx` | 39 | `partners` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/page.tsx` | 34 | `profiles` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/page.tsx` | 37 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/page.tsx` | 41 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/page.tsx` | 44 | `appointments` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/parceiros/page.tsx` | 32 | `partners` | Lê (select) | `id, user_id, partner_type, plan_id, status, referral_code, coupon_code, sponsor_partner_id, document_number, phone, pix_key, city, state, bi` | Servidor | Comum (session) |
| `src/app/admin/parceiros/page.tsx` | 32 | `profiles (join em partners)` | Lê (join) | `full_name, email` | Servidor | Comum (session) |
| `src/app/admin/parceiros/page.tsx` | 46 | `sale_splits (join em partner_commissions)` | Lê (join) | `gross_amount` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 28 | `profiles` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 30 | `profiles` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 34 | `profiles` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 37 | `appointments` | Lê (select) | `id, status, price_total` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 38 | `orders` | Lê (select) | `id, status, total_amount` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 40 | `payments` | Lê (select) | `id, status, amount_total, platform_fee, provider_net, method, created_at` | Servidor | Comum (session) |
| `src/app/admin/relatorios/page.tsx` | 44 | `providers` | Lê (select) | `id, business_name, type, rating_avg, rating_count` | Servidor | Comum (session) |
| `src/app/admin/usuarios/page.tsx` | 19 | `profiles` | Lê (select) | `id, full_name, email, phone, is_tutor, is_provider, is_admin, is_blocked, created_at` | Servidor | Comum (session) |
| `src/app/agenda/page.tsx` | 25 | `appointments` | Lê (select) | `id, starts_at, ends_at, status, price_total, notes, cancellation_reason, providers(business_name, slug), services(name), pets(name), provide` | Servidor | Comum (session) |
| `src/app/agenda/page.tsx` | 25 | `providers (join em appointments)` | Lê (join) | `business_name, slug` | Servidor | Comum (session) |
| `src/app/agendar/[providerId]/page.tsx` | 40 | `providers` | Lê (select) | `id, business_name, slug, approval_status` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 31 | `profiles` | Lê (select) | `is_admin` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 88 | `sale_splits` | Lê (select) | `gross_amount, payment_fee_amount, ecosystem_fee_amount, partner_commissions_total, axpet_net_amount, provider_net_amount, status` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 109 | `partners` | Lê (select) | `partner_type, status` | Servidor | Admin (service_role) |
| `src/app/api/admin/caramelo/route.ts` | 135 | `event_tickets` | Lê (select) | `status, buyer_total, platform_fee` | Servidor | Admin (service_role) |
| `src/app/api/admin/caramelo/route.ts` | 157 | `product_subscriptions` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 161 | `club_memberships` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 194 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 198 | `partners` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 229 | `profiles` | Lê (select) | `id` | Servidor | Admin (service_role) |
| `src/app/api/admin/caramelo/route.ts` | 232 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/admin/caramelo/route.ts` | 235 | `appointments` | Lê (select) | `id` | Servidor | Admin (service_role) |
| `src/app/api/admin/caramelo/route.ts` | 236 | `orders` | Lê (select) | `id` | Servidor | Admin (service_role) |
| `src/app/api/admin/caramelo/route.ts` | 238 | `partners` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/ads/campaigns/create/route.ts` | 50 | `providers` | Lê (select) | `id, business_name, ad_credits_balance, is_featured_until` | Servidor | Comum (session) |
| `src/app/api/ads/campaigns/create/route.ts` | 130 | `providers` | Grava (update) | `ad_credits_balance, is_featured_until` | Servidor | Comum (session) |
| `src/app/api/ads/credits/buy/route.ts` | 39 | `providers` | Lê (select) | `id, business_name, ad_credits_balance` | Servidor | Comum (session) |
| `src/app/api/ads/credits/buy/route.ts` | 50 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/ads/credits/buy/route.ts` | 75 | `providers` | Grava (update) | `ad_credits_balance` | Servidor | Comum (session) |
| `src/app/api/ads/credits/buy/route.ts` | 126 | `payments` | Grava (insert) | `payer_id, provider_id, reference_type, reference_id, gateway, gateway_payment_id, amount_total, platform_fee, payment_fee_percent, payment_f` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 34 | `appointments` | Lê (select) | `id, tutor_id, provider_id, starts_at, status, providers(user_id, business_name), services(name), pets(name)` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 34 | `providers (join em appointments)` | Lê (join) | `user_id, business_name` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 74 | `appointments` | Grava (update) | `status` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 82 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 103 | `appointments` | Grava (update) | `status` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 111 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 153 | `appointments` | Grava (update) | `status, cancelled_by, cancellation_reason` | Servidor | Comum (session) |
| `src/app/api/appointments/[id]/status/route.ts` | 167 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Comum (session) |
| `src/app/api/appointments/route.ts` | 73 | `providers` | Lê (select) | `id, user_id, business_name, approval_status` | Servidor | Comum (session) |
| `src/app/api/appointments/route.ts` | 122 | `appointments` | Lê (select) | `slot_owner_id` | Servidor | Comum (session) |
| `src/app/api/appointments/route.ts` | 169 | `appointments` | Grava (insert) | `tutor_id, pet_id, provider_id, staff_id, slot_owner_id, service_id, starts_at, ends_at, status, price_total, commission_percent, commission_` | Servidor | Comum (session) |
| `src/app/api/appointments/route.ts` | 220 | `notifications` | Grava (insert) | `[ { user_id: providerRes.data.user_id, title: "Novo agendamento recebido!", body` | Servidor | Comum (session) |
| `src/app/api/appointments/slots/route.ts` | 69 | `appointments` | Lê (select) | `starts_at, ends_at, slot_owner_id` | Servidor | Comum (session) |
| `src/app/api/caramelo/route.ts` | 117 | `providers` | Lê (select) | `id, slug, business_name, type, description, address_neighborhood, address_city, rating_avg, serves_at_home` | Servidor | Comum (session) |
| `src/app/api/caramelo/route.ts` | 125 | `providers (join em services)` | Lê (join) | `id, slug, business_name, address_neighborhood, address_city` | Servidor | Comum (session) |
| `src/app/api/caramelo/route.ts` | 132 | `providers (join em products)` | Lê (join) | `business_name` | Servidor | Comum (session) |
| `src/app/api/cart/route.ts` | 38 | `providers (join em products)` | Lê (join) | `id, business_name, slug, offers_pickup, offers_local_delivery, local_delivery_fee, free_shipping_min_order, offers_express_delivery, express` | Servidor | Comum (session) |
| `src/app/api/club/subscribe/route.ts` | 40 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/club/subscribe/route.ts` | 60 | `club_memberships` | Grava (upsert) | `user_id, status, monthly_price, started_at, so, expires_at, updated_at` | Servidor | Comum (session) |
| `src/app/api/club/subscribe/route.ts` | 128 | `payments` | Grava (insert) | `payer_id, provider_id, reference_type, reference_id, gateway, gateway_payment_id, amount_total, platform_fee, payment_fee_percent, payment_f` | Servidor | Comum (session) |
| `src/app/api/events/tickets/checkin/route.ts` | 37 | `profiles` | Lê (select) | `is_admin` | Servidor | Comum (session) |
| `src/app/api/events/tickets/checkin/route.ts` | 67 | `event_tickets` | Lê (select) | `id, event_id, attendee_name, attendee_email, qr_code_token, status, checked_in_at, event_ticket_lots(name)` | Servidor | Comum (session) |
| `src/app/api/events/tickets/checkin/route.ts` | 112 | `event_tickets` | Grava (update) | `status, checked_in_at, checked_in_by` | Servidor | Comum (session) |
| `src/app/api/events/tickets/purchase/route.ts` | 75 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/events/tickets/purchase/route.ts` | 168 | `payments` | Grava (insert) | `payer_id, provider_id, reference_type, reference_id, gateway, gateway_payment_id, method, amount_total, platform_fee, payment_fee_percent, p` | Servidor | Comum (session) |
| `src/app/api/events/tickets/purchase/route.ts` | 202 | `sale_splits` | Grava (insert) | `payment_id, reference_type, reference_id, provider_id, payer_id, payment_method, gross_amount, payment_fee_percent, payment_fee_amount, ecos` | Servidor | Admin (service_role) |
| `src/app/api/events/tickets/purchase/route.ts` | 248 | `event_tickets` | Grava (insert) | `ticketsToInsert` | Servidor | Comum (session) |
| `src/app/api/events/tickets/purchase/route.ts` | 265 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Admin (service_role) |
| `src/app/api/orders/checkout/route.ts` | 99 | `providers (join em products)` | Lê (join) | `id, user_id, business_name, address_zip, offers_pickup, offers_local_delivery, local_delivery_fee, free_shipping_min_order, offers_express_d` | Servidor | Comum (session) |
| `src/app/api/orders/checkout/route.ts` | 249 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/orders/checkout/route.ts` | 254 | `club_memberships` | Lê (select) | `status` | Servidor | Comum (session) |
| `src/app/api/orders/checkout/route.ts` | 473 | `orders` | Grava (insert) | `orderInsertPayload` | Servidor | Comum (session) |
| `src/app/api/orders/checkout/route.ts` | 614 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Comum (session) |
| `src/app/api/orders/checkout/route.ts` | 672 | `payments` | Grava (insert) | `payer_id, provider_id, reference_type, reference_id, gateway, gateway_payment_id, method, amount_total, platform_fee, payment_fee_percent, p` | Servidor | Comum (session) |
| `src/app/api/orders/checkout/route.ts` | 707 | `sale_splits` | Grava (insert) | `payment_id, reference_type, reference_id, provider_id, payer_id, payment_method, gross_amount, payment_fee_percent, payment_fee_amount, ecos` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 109 | `partners` | Lê (select) | `id, status, referral_code, coupon_code` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 128 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 141 | `partners` | Lê (select) | `id, user_id, status` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 164 | `partners` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 181 | `partners` | Grava (update) | `partner_type, plan_id, status, sponsor_partner_id, document_number, phone, pix_key, city, state, bio, accepted_terms_at, rejection_reason, u` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 210 | `partners` | Grava (insert) | `user_id, partner_type, plan_id, status, referral_code, coupon_code, sponsor_partner_id, document_number, phone, pix_key, city, state, bio, a` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 288 | `payments` | Grava (insert) | `payer_id, provider_id, reference_type, reference_id, gateway, gateway_payment_id, amount_total, platform_fee, payment_fee_percent, payment_f` | Servidor | Comum (session) |
| `src/app/api/partners/apply/route.ts` | 326 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Admin (service_role) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 32 | `payments` | Lê (select) | `id, payer_id, reference_type, reference_id, status` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 46 | `payments` | Grava (update) | `status, updated_at` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 52 | `sale_splits` | Grava (update) | `status` | Servidor | Admin (service_role) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 59 | `appointments` | Grava (update) | `payment_status` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 65 | `partners` | Grava (update) | `status, updated_at` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 74 | `event_tickets` | Grava (update) | `status` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 84 | `club_memberships` | Grava (update) | `status, started_at, expires_at, updated_at` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 99 | `providers` | Lê (select) | `id, ad_credits_balance` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 106 | `providers` | Grava (update) | `ad_credits_balance` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 119 | `orders` | Grava (update) | `payment_status` | Servidor | Comum (session) |
| `src/app/api/payments/[id]/confirm-sandbox/route.ts` | 125 | `notifications` | Grava (insert) | `user_id, title, body, link_url` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 61 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 97 | `appointments` | Lê (select) | `id, tutor_id, provider_id, price_total, providers(business_name, asaas_wallet_id), services(name)` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 97 | `providers (join em appointments)` | Lê (join) | `business_name, asaas_wallet_id` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 126 | `orders` | Lê (select) | `id, provider_id, total_amount` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 251 | `payments` | Grava (insert) | `payer_id, provider_id, gateway, gateway_payment_id, amount_total, platform_fee, payment_fee_percent, payment_fee_amount, ecosystem_fee_perce` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 285 | `sale_splits` | Grava (insert) | `payment_id, provider_id, payer_id, payment_method, gross_amount, payment_fee_percent, payment_fee_amount, ecosystem_fee_percent, ecosystem_f` | Servidor | Comum (session) |
| `src/app/api/payments/create/route.ts` | 324 | `appointments` | Grava (update) | `commission_percent, commission_amount, provider_amount, payment_status` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 38 | `payments` | Lê (select) | `id, payer_id, provider_id, reference_type, reference_id` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 61 | `payments` | Grava (update) | `status, updated_at` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 67 | `sale_splits` | Grava (update) | `status` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 87 | `appointments` | Grava (update) | `payment_status` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 93 | `partners` | Grava (update) | `status, updated_at` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 104 | `event_tickets` | Grava (update) | `status` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 110 | `event_tickets` | Grava (update) | `status` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 122 | `club_memberships` | Grava (update) | `status, started_at, expires_at, updated_at` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 139 | `providers` | Lê (select) | `id, ad_credits_balance` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 147 | `providers` | Grava (update) | `ad_credits_balance` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 161 | `orders` | Grava (update) | `payment_status` | Servidor | Comum (session) |
| `src/app/api/payments/webhook/route.ts` | 167 | `notifications` | Grava (insert) | `user_id, title, body, link_url` | Servidor | Admin (service_role) |
| `src/app/api/pets/[id]/records/[recordId]/attachment/route.ts` | 67 | `profiles` | Lê (select) | `is_admin` | Servidor | Comum (session) |
| `src/app/api/pets/[id]/records/[recordId]/attachment/route.ts` | 78 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/pets/[id]/records/[recordId]/attachment/route.ts` | 85 | `appointments` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/pets/[id]/tutors/[inviteId]/route.ts` | 68 | `profiles` | Lê (select) | `full_name` | Servidor | Admin (service_role) |
| `src/app/api/pets/[id]/tutors/[inviteId]/route.ts` | 72 | `notifications` | Grava (insert) | `user_id, title` | Servidor | Admin (service_role) |
| `src/app/api/pets/[id]/tutors/route.ts` | 80 | `profiles` | Lê (select) | `id, full_name, email` | Servidor | Comum (session) |
| `src/app/api/pets/[id]/tutors/route.ts` | 165 | `profiles` | Lê (select) | `full_name` | Servidor | Comum (session) |
| `src/app/api/pets/[id]/tutors/route.ts` | 170 | `notifications` | Grava (insert) | `user_id, title` | Servidor | Admin (service_role) |
| `src/app/api/providers/[id]/cnpj-card/route.ts` | 21 | `profiles` | Lê (select) | `is_admin` | Servidor | Comum (session) |
| `src/app/api/providers/[id]/cnpj-card/route.ts` | 26 | `providers` | Lê (select) | `id, user_id, cnpj_card_path` | Servidor | Comum (session) |
| `src/app/api/providers/onboarding/route.ts` | 140 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/providers/onboarding/route.ts` | 158 | `providers` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/api/providers/onboarding/route.ts` | 168 | `providers` | Grava (insert) | `user_id, type, business_name, slug, document_type, document_number, cnpj_card_path, cnae_primary, cnae_primary_desc, cnae_secondary, cnae_ve` | Servidor | Comum (session) |
| `src/app/api/providers/onboarding/route.ts` | 212 | `profiles` | Grava (update) | `is_provider, phone, updated_at` | Servidor | Comum (session) |
| `src/app/api/providers/onboarding/route.ts` | 220 | `notifications` | Grava (insert) | `user_id, title, body, link_url` | Servidor | Comum (session) |
| `src/app/api/reviews/[id]/reply/route.ts` | 34 | `providers (join em reviews)` | Lê (join) | `user_id, business_name, slug` | Servidor | Comum (session) |
| `src/app/api/reviews/[id]/reply/route.ts` | 72 | `notifications` | Grava (insert) | `user_id, title` | Servidor | Comum (session) |
| `src/app/api/reviews/route.ts` | 43 | `appointments` | Lê (select) | `id, tutor_id, provider_id, status, providers(user_id)` | Servidor | Comum (session) |
| `src/app/api/reviews/route.ts` | 43 | `providers (join em appointments)` | Lê (join) | `user_id` | Servidor | Comum (session) |
| `src/app/api/reviews/route.ts` | 80 | `orders` | Lê (select) | `id, tutor_id, provider_id, status, providers(user_id)` | Servidor | Comum (session) |
| `src/app/api/reviews/route.ts` | 80 | `providers (join em orders)` | Lê (join) | `user_id` | Servidor | Comum (session) |
| `src/app/api/reviews/route.ts` | 150 | `providers` | Grava (update) | `rating_avg, rating_count` | Servidor | Comum (session) |
| `src/app/api/reviews/route.ts` | 155 | `notifications` | Grava (insert) | `user_id, title` | Servidor | Comum (session) |
| `src/app/api/shipping/quote/route.ts` | 52 | `providers` | Lê (select) | `id, business_name, address_zip` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 73 | `providers (join em products)` | Lê (join) | `id, user_id, business_name, offers_pickup, offers_local_delivery, local_delivery_fee, asaas_wallet_id` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 88 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 219 | `orders` | Grava (insert) | `checkout_group_id, tutor_id, provider_id, delivery_method, delivery_address, null, delivery_fee, total_amount, commission_amount, provider_a` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 263 | `product_subscriptions` | Grava (insert) | `tutor_id, provider_id, product_id, quantity, interval_days, unit_price, discount_percent, final_price, delivery_method, delivery_address, nu` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 338 | `payments` | Grava (insert) | `payer_id, provider_id, reference_type, reference_id, gateway, gateway_payment_id, method, amount_total, platform_fee, payment_fee_percent, p` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 371 | `sale_splits` | Grava (insert) | `payment_id, reference_type, reference_id, provider_id, payer_id, payment_method, gross_amount, payment_fee_percent, payment_fee_amount, ecos` | Servidor | Comum (session) |
| `src/app/api/subscriptions/create/route.ts` | 406 | `notifications` | Grava (insert) | `[ { user_id: prov.user_id, title: "Nova assinatura recorrente na loja!", body: `` | Servidor | Admin (service_role) |
| `src/app/api/subscriptions/renew-due/route.ts` | 31 | `profiles` | Lê (select) | `is_admin` | Servidor | Comum (session) |
| `src/app/api/subscriptions/renew-due/route.ts` | 45 | `product_subscriptions` | Lê (select) | `id, tutor_id, provider_id, product_id, quantity, interval_days, discount_percent, delivery_method, delivery_address, payment_method, product` | Servidor | Comum (session) |
| `src/app/api/subscriptions/renew-due/route.ts` | 45 | `providers (join em product_subscriptions)` | Lê (join) | `user_id, local_delivery_fee` | Servidor | Comum (session) |
| `src/app/api/subscriptions/renew-due/route.ts` | 120 | `orders` | Grava (insert) | `checkout_group_id, tutor_id, provider_id, delivery_method, delivery_address, delivery_fee, total_amount, commission_amount, provider_amount,` | Servidor | Comum (session) |
| `src/app/api/subscriptions/renew-due/route.ts` | 161 | `product_subscriptions` | Grava (update) | `next_billing_date, last_order_id, updated_at` | Servidor | Comum (session) |
| `src/app/api/subscriptions/renew-due/route.ts` | 169 | `notifications` | Grava (insert) | `user_id, title, body` | Servidor | Admin (service_role) |
| `src/app/assinaturas/page.tsx` | 25 | `product_subscriptions` | Lê (select) | `id, product_id, quantity, interval_days, discount_percent, final_price, status, next_billing_date, payment_method, products(name, image_urls` | Servidor | Comum (session) |
| `src/app/assinaturas/page.tsx` | 25 | `providers (join em product_subscriptions)` | Lê (join) | `business_name, slug` | Servidor | Comum (session) |
| `src/app/avaliar/[tipo]/[id]/page.tsx` | 31 | `appointments` | Lê (select) | `id, status, providers(business_name, slug), services(name), pets(name)` | Servidor | Comum (session) |
| `src/app/avaliar/[tipo]/[id]/page.tsx` | 31 | `providers (join em appointments)` | Lê (join) | `business_name, slug` | Servidor | Comum (session) |
| `src/app/avaliar/[tipo]/[id]/page.tsx` | 62 | `orders` | Lê (select) | `id, status, providers(business_name, slug)` | Servidor | Comum (session) |
| `src/app/avaliar/[tipo]/[id]/page.tsx` | 62 | `providers (join em orders)` | Lê (join) | `business_name, slug` | Servidor | Comum (session) |
| `src/app/cachiblack/page.tsx` | 24 | `providers (join em products)` | Lê (join) | `business_name, slug, cashback_percent, loyalty_mode` | Servidor | Comum (session) |
| `src/app/carteira/page.tsx` | 37 | `club_memberships` | Lê (select) | `status, expires_at` | Servidor | Comum (session) |
| `src/app/carteira/page.tsx` | 42 | `providers (join em loyalty_wallets)` | Lê (join) | `business_name, slug` | Servidor | Comum (session) |
| `src/app/carteira/page.tsx` | 47 | `providers (join em loyalty_transactions)` | Lê (join) | `business_name` | Servidor | Comum (session) |
| `src/app/comunidade/eventos/[slug]/page.tsx` | 51 | `profiles` | Lê (select) | `full_name, email` | Servidor | Comum (session) |
| `src/app/comunidade/eventos/checkin/[eventId]/page.tsx` | 41 | `event_tickets` | Lê (select) | `id, attendee_name, qr_code_token, status, checked_in_at, event_ticket_lots(name)` | Servidor | Comum (session) |
| `src/app/comunidade/eventos/promotor/page.tsx` | 28 | `profiles` | Lê (select) | `full_name` | Servidor | Comum (session) |
| `src/app/comunidade/eventos/promotor/page.tsx` | 43 | `event_tickets (join em events)` | Lê (join) | `status, promoter_net` | Servidor | Comum (session) |
| `src/app/comunidade/page.tsx` | 59 | `profiles (join em community_posts)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/comunidade/page.tsx` | 59 | `providers (join em community_posts)` | Lê (join) | `business_name, slug, type` | Servidor | Comum (session) |
| `src/app/comunidade/page.tsx` | 108 | `profiles (join em community_comments)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/feed/page.tsx` | 47 | `providers (join em stories)` | Lê (join) | `id, business_name, slug, logo_url` | Servidor | Comum (session) |
| `src/app/feed/page.tsx` | 54 | `providers (join em posts)` | Lê (join) | `id, business_name, slug, logo_url, address_city` | Servidor | Comum (session) |
| `src/app/feed/page.tsx` | 94 | `providers (join em ad_campaigns)` | Lê (join) | `business_name, slug, logo_url, address_city, address_state, approval_status` | Servidor | Comum (session) |
| `src/app/ingressos/page.tsx` | 26 | `event_tickets` | Lê (select) | `id, qr_code_token, attendee_name, buyer_total, status, checked_in_at, payment_id, event_ticket_lots(name), events(title, slug, starts_at, ve` | Servidor | Comum (session) |
| `src/app/layout.tsx` | 105 | `notifications` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/loja/page.tsx` | 28 | `providers (join em products)` | Lê (join) | `business_name, slug, approval_status` | Servidor | Comum (session) |
| `src/app/loja/produto/[id]/page.tsx` | 27 | `providers (join em products)` | Lê (join) | `business_name, slug, offers_pickup, offers_local_delivery, local_delivery_fee, address_city, address_state, loyalty_mode, cashback_percent, ` | Servidor | Comum (session) |
| `src/app/notificacoes/page.tsx` | 23 | `notifications` | Lê (select) | `id, title, body, link_url, is_read, created_at` | Servidor | Comum (session) |
| `src/app/pagamento/[paymentId]/page.tsx` | 29 | `payments` | Lê (select) | `id, reference_type, method, amount_total, platform_fee, payment_fee_percent, payment_fee_amount, ecosystem_fee_percent, ecosystem_fee_amount` | Servidor | Comum (session) |
| `src/app/page.tsx` | 94 | `providers` | Lê (select) | `id, slug, type, business_name, description, logo_url, address_neighborhood, address_city, latitude, longitude, rating_avg, rating_count, ser` | Servidor | Comum (session) |
| `src/app/page.tsx` | 118 | `providers (join em stories)` | Lê (join) | `id, business_name, slug, logo_url` | Servidor | Comum (session) |
| `src/app/painel/agenda/page.tsx` | 19 | `appointments` | Lê (select) | `id, starts_at, ends_at, status, price_total, provider_amount, commission_percent, notes, share_health_card, pet_id, profiles!appointments_tu` | Servidor | Comum (session) |
| `src/app/painel/agenda/page.tsx` | 19 | `profiles (join em appointments)` | Lê (join) | `full_name, phone` | Servidor | Comum (session) |
| `src/app/painel/agenda/page.tsx` | 50 | `providers (join em pet_health_records)` | Lê (join) | `business_name` | Servidor | Comum (session) |
| `src/app/painel/anuncios/page.tsx` | 32 | `providers` | Lê (select) | `ad_credits_balance` | Servidor | Comum (session) |
| `src/app/painel/financeiro/page.tsx` | 20 | `payments` | Lê (select) | `id, reference_type, method, amount_total, platform_fee, provider_net, status, release_at, released_at, created_at` | Servidor | Comum (session) |
| `src/app/painel/financeiro/page.tsx` | 33 | `providers` | Lê (select) | `asaas_wallet_id` | Servidor | Comum (session) |
| `src/app/painel/page.tsx` | 45 | `appointments` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/painel/pedidos/page.tsx` | 23 | `orders` | Lê (select) | `id, tutor_id, delivery_method, total_amount, provider_amount, status, payment_status, created_at, profiles!orders_tutor_id_fkey(full_name), ` | Servidor | Comum (session) |
| `src/app/painel/pedidos/page.tsx` | 23 | `profiles (join em orders)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 33 | `partners` | Lê (select) | `*` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 48 | `sale_splits (join em partner_commissions)` | Lê (join) | `gross_amount` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 61 | `partners` | Lê (select) | `id, partner_type, status, coupon_code, created_at, profiles(full_name)` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 61 | `profiles (join em partners)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 90 | `partners` | Lê (select) | `id, partner_type, status, coupon_code, created_at, profiles(full_name)` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 90 | `profiles (join em partners)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 106 | `partners` | Lê (select) | `id, partner_type, status, coupon_code, created_at, profiles(full_name)` | Servidor | Comum (session) |
| `src/app/parceiro/page.tsx` | 106 | `profiles (join em partners)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/parceiros/page.tsx` | 63 | `partners` | Lê (select) | `*` | Servidor | Comum (session) |
| `src/app/parceiros/page.tsx` | 73 | `payments` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/app/pedidos/page.tsx` | 24 | `orders` | Lê (select) | `id, delivery_method, subtotal, delivery_fee, total_amount, status, payment_status, created_at, providers(business_name, slug), order_items(i` | Servidor | Comum (session) |
| `src/app/pedidos/page.tsx` | 24 | `providers (join em orders)` | Lê (join) | `business_name, slug` | Servidor | Comum (session) |
| `src/app/perfil/pets/[id]/carteirinha/page.tsx` | 44 | `providers (join em pet_health_records)` | Lê (join) | `business_name` | Servidor | Comum (session) |
| `src/app/perfil/pets/[id]/editar/page.tsx` | 38 | `profiles (join em pets)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/perfil/pets/[id]/editar/page.tsx` | 45 | `profiles (join em pet_tutors)` | Lê (join) | `full_name, email` | Servidor | Comum (session) |
| `src/app/perfil/pets/page.tsx` | 38 | `profiles (join em pet_tutors)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/pet/[id]/page.tsx` | 47 | `profiles` | Lê (select) | `full_name` | Servidor | Comum (session) |
| `src/app/pet/[id]/page.tsx` | 52 | `profiles (join em pet_tutors)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/profissional/[slug]/page.tsx` | 36 | `providers` | Lê (select) | `*` | Servidor | Comum (session) |
| `src/app/profissional/[slug]/page.tsx` | 76 | `profiles (join em reviews)` | Lê (join) | `full_name` | Servidor | Comum (session) |
| `src/app/reels/page.tsx` | 14 | `providers (join em posts)` | Lê (join) | `id, business_name, slug, logo_url` | Servidor | Comum (session) |
| `src/app/servicos/page.tsx` | 48 | `providers` | Lê (select) | `id, slug, type, business_name, description, logo_url, address_neighborhood, address_city, address_state, latitude, longitude, serves_at_home` | Servidor | Comum (session) |
| `src/components/admin/AdminEventsClient.tsx` | 74 | `notifications` | Grava (insert) | `user_id, title, aprovado` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/AdminPartnersClient.tsx` | 152 | `partners` | Grava (update) | `status, rejection_reason, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/AdminPartnersClient.tsx` | 179 | `notifications` | Grava (insert) | `user_id, title, body, link_url` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/AdminPartnersClient.tsx` | 341 | `notifications` | Grava (insert) | `user_id, title, body` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/ApprovalsManager.tsx` | 89 | `providers` | Grava (update) | `approval_status, rejection_reason, null, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/ApprovalsManager.tsx` | 124 | `notifications` | Grava (insert) | `user_id` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/CommunityModerationManager.tsx` | 118 | `notifications` | Grava (insert) | `user_id, title, body, link_url` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/SupportManager.tsx` | 90 | `notifications` | Grava (insert) | `user_id, title` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/UsersManager.tsx` | 51 | `profiles` | Grava (update) | `is_blocked` | Cliente (navegador) | Comum (browser) |
| `src/components/admin/UsersManager.tsx` | 72 | `profiles` | Grava (update) | `is_admin` | Cliente (navegador) | Comum (browser) |
| `src/components/ads/SponsoredShowcase.tsx` | 21 | `providers (join em ad_campaigns)` | Lê (join) | `id, business_name, slug, logo_url, address_city, address_state, rating_avg, approval_status` | Servidor | Comum (session) |
| `src/components/auth/RegisterFlow.tsx` | 288 | `profiles` | Grava (update) | `full_name, phone, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/notifications/NotificationsList.tsx` | 36 | `notifications` | Grava (update) | `is_read` | Cliente (navegador) | Comum (browser) |
| `src/components/notifications/NotificationsList.tsx` | 51 | `notifications` | Grava (update) | `is_read` | Cliente (navegador) | Comum (browser) |
| `src/components/panel/FinancialDashboard.tsx` | 72 | `providers` | Grava (update) | `asaas_wallet_id, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/panel/ProviderOrdersManager.tsx` | 42 | `orders` | Grava (update) | `status, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/panel/ProviderOrdersManager.tsx` | 48 | `notifications` | Grava (insert) | `user_id, title, atualizado` | Cliente (navegador) | Comum (browser) |
| `src/components/panel/ProviderProfileEditor.tsx` | 123 | `providers` | Grava (update) | `updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/panel/ProviderProfileEditor.tsx` | 165 | `providers` | Grava (update) | `gallery_urls, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/panel/ProviderProfileEditor.tsx` | 218 | `providers` | Grava (update) | `(ver código)` | Cliente (navegador) | Comum (browser) |
| `src/components/profile/ProfileEditor.tsx` | 42 | `profiles` | Grava (update) | `full_name, phone, updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/shop/MySubscriptionsClient.tsx` | 58 | `product_subscriptions` | Grava (update) | `updated_at` | Cliente (navegador) | Comum (browser) |
| `src/components/social/FeedClient.tsx` | 216 | `profiles (join em post_comments)` | Lê (join) | `full_name` | Cliente (navegador) | Comum (browser) |
| `src/lib/auth.ts` | 56 | `profiles` | Lê (select) | `id, full_name, email, phone, avatar_url, is_tutor, is_provider, is_admin, is_blocked` | Servidor | Comum (session) |
| `src/lib/auth.ts` | 63 | `providers` | Lê (select) | `id, type, business_name, slug, approval_status, rejection_reason` | Servidor | Comum (session) |
| `src/lib/partner-commissions.ts` | 264 | `partners` | Lê (select) | `id, user_id, partner_type, status, referral_code, coupon_code, sponsor_partner_id` | Servidor | Comum (session) |
| `src/lib/partner-commissions.ts` | 286 | `partners` | Lê (select) | `id, user_id, partner_type, status, referral_code, coupon_code, sponsor_partner_id` | Servidor | Comum (session) |
| `src/lib/partner-commissions.ts` | 349 | `sale_splits` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/lib/partner-commissions.ts` | 371 | `sale_splits` | Lê (select) | `id` | Servidor | Comum (session) |
| `src/lib/provider-auth.ts` | 52 | `providers` | Lê (select) | `*` | Servidor | Comum (session) |
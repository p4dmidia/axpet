-- ============================================================================
-- AXPET — Buckets de Storage e Políticas de Acesso
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('pets', 'pets', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('providers', 'providers', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('products', 'products', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('social-media', 'social-media', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']),
  ('banners', 'banners', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Leitura pública dos buckets públicos
CREATE POLICY "public_read_buckets" ON storage.objects
  FOR SELECT
  USING (bucket_id IN ('avatars', 'pets', 'providers', 'products', 'social-media', 'banners'));

-- Upload autenticado apenas na própria pasta (<user_id>/...)
CREATE POLICY "auth_upload_own_folder" ON storage.objects
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND bucket_id IN ('avatars', 'pets', 'providers', 'products', 'social-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "auth_update_own_folder" ON storage.objects
  FOR UPDATE
  USING (
    auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "auth_delete_own_folder" ON storage.objects
  FOR DELETE
  USING (
    auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admin pode gerenciar banners
CREATE POLICY "admin_manage_banners" ON storage.objects
  FOR ALL
  USING (bucket_id = 'banners' AND public.is_admin())
  WITH CHECK (bucket_id = 'banners' AND public.is_admin());

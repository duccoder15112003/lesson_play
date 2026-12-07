-- 0004_storage_and_realtime.sql
-- activity-media Storage bucket (2MB limit, safe image/audio MIME types, NO SVG) + RLS + Realtime publication.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'activity-media',
  'activity-media',
  true,
  2097152,
  ARRAY[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "activity_media_public_read" ON storage.objects;
CREATE POLICY "activity_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'activity-media');

DROP POLICY IF EXISTS "activity_media_owner_insert" ON storage.objects;
CREATE POLICY "activity_media_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'activity-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "activity_media_owner_update" ON storage.objects;
CREATE POLICY "activity_media_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'activity-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'activity-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "activity_media_owner_delete" ON storage.objects;
CREATE POLICY "activity_media_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'activity-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_publication
    WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'submissions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.submissions;
  END IF;
END
$$;

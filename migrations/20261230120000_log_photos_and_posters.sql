-- Personal photos and the poster chosen for each diary entry. They live apart from
-- public.logs because entries of a public profile can be read by anyone, and these cannot.
BEGIN;

CREATE TABLE public.log_photos (
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id, id),
  FOREIGN KEY (user_id, event_id) REFERENCES public.logs(user_id, event_id) ON DELETE CASCADE
);

-- No row means the automatic poster. Removing the chosen photo goes back to it.
CREATE TABLE public.log_posters (
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  scene text CHECK (scene ~ '^[a-z]{1,20}$'),
  photo_id uuid,
  PRIMARY KEY (user_id, event_id),
  FOREIGN KEY (user_id, event_id) REFERENCES public.logs(user_id, event_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id, event_id, photo_id) REFERENCES public.log_photos(user_id, event_id, id) ON DELETE CASCADE,
  CONSTRAINT log_posters_one_choice CHECK (num_nonnulls(scene, photo_id) = 1)
);

ALTER TABLE public.log_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_posters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.log_photos, public.log_posters FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.log_photos TO authenticated;
GRANT INSERT (user_id, event_id) ON public.log_photos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.log_posters TO authenticated;

CREATE POLICY "Read own photos" ON public.log_photos FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Add own photos" ON public.log_photos FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Remove own photos" ON public.log_photos FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Manage own posters" ON public.log_posters FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Twelve photos per entry. Locking the entry keeps simultaneous uploads honest.
CREATE FUNCTION public.limit_log_photos() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.logs WHERE user_id = NEW.user_id AND event_id = NEW.event_id FOR UPDATE;
  IF (SELECT count(*) FROM public.log_photos WHERE user_id = NEW.user_id AND event_id = NEW.event_id) >= 12 THEN
    RAISE EXCEPTION 'photo_limit' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.limit_log_photos FROM PUBLIC, anon, authenticated;
CREATE TRIGGER limit_log_photos BEFORE INSERT ON public.log_photos
  FOR EACH ROW EXECUTE FUNCTION public.limit_log_photos();

-- Private files at <user>/<event>/<photo>.jpg. The row comes first, so nothing can be
-- uploaded beyond the limit or outside an entry of one's own.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('log-photos', 'log-photos', FALSE, 5242880, ARRAY['image/jpeg']);

CREATE POLICY "Read own photo files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'log-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));
CREATE POLICY "Upload own photo files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'log-photos' AND EXISTS (
    SELECT 1 FROM public.log_photos p
    WHERE p.user_id = (SELECT auth.uid())
      AND objects.name = p.user_id || '/' || p.event_id || '/' || p.id || '.jpg'
  ));
CREATE POLICY "Remove own photo files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'log-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));

COMMIT;

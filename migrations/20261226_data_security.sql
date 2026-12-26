-- Data and security hardening. Run once, as a whole, in the Supabase SQL editor.
BEGIN;

-- 1. No ratings on shows you have not attended yet; track edits.
UPDATE public.logs SET rating = NULL WHERE status = 'Going' AND rating IS NOT NULL;
ALTER TABLE public.logs
  ADD CONSTRAINT logs_going_without_rating CHECK (status = 'Attended' OR rating IS NULL),
  ADD COLUMN updated_at timestamptz;
UPDATE public.logs SET updated_at = created_at;
ALTER TABLE public.logs
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;
CREATE TRIGGER on_log_updated BEFORE UPDATE ON public.logs
  FOR EACH ROW EXECUTE PROCEDURE public.set_profile_updated_at();

-- 2. Merge duplicate venues, then keep them unique.
CREATE TEMP TABLE venue_merge ON COMMIT DROP AS
SELECT id, first_value(id) OVER (
         PARTITION BY lower(btrim(name)), lower(btrim(city)), lower(btrim(country))
         ORDER BY (ticketmaster_id IS NULL), id::text
       ) AS keep_id
FROM public.venues;
UPDATE public.events e SET venue_id = m.keep_id FROM venue_merge m WHERE e.venue_id = m.id AND m.id <> m.keep_id;
DELETE FROM public.venues v USING venue_merge m WHERE v.id = m.id AND m.id <> m.keep_id;
CREATE UNIQUE INDEX venues_identity_unique
  ON public.venues (lower(btrim(name)), lower(btrim(city)), lower(btrim(country)));

-- 3. The shared catalogue is no longer writable by users directly.
DROP POLICY IF EXISTS "Users can insert venues." ON public.venues;
DROP POLICY IF EXISTS "Users can insert events." ON public.events;
DROP POLICY IF EXISTS "Users can insert artists." ON public.artists;
DROP POLICY IF EXISTS "Users can insert event_artists." ON public.event_artists;

-- 4. Private profiles keep their diary and best gigs to themselves.
DROP POLICY IF EXISTS "Public read access for logs." ON public.logs;
CREATE POLICY "Logs are visible to their owner or for public profiles." ON public.logs FOR SELECT
  USING (user_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = logs.user_id AND p.is_public));
DROP POLICY IF EXISTS "Public read access for best_gigs." ON public.best_gigs;
CREATE POLICY "Best gigs are visible to their owner or for public profiles." ON public.best_gigs FOR SELECT
  USING (user_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = best_gigs.user_id AND p.is_public));

-- 5. Log a gig (venue, event, log, bands) in a single transaction.
CREATE FUNCTION public.log_gig(
  p_title text, p_date date, p_image_url text,
  p_venue_name text, p_venue_city text, p_venue_country text,
  p_status text, p_rating numeric, p_review text, p_bands jsonb
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_venue uuid;
  v_event uuid;
  v_artist uuid;
  v_band jsonb;
  v_name text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to log a gig.' USING ERRCODE = '42501';
  END IF;
  IF coalesce(btrim(p_title), '') = '' OR p_date IS NULL OR coalesce(btrim(p_venue_name), '') = ''
     OR coalesce(btrim(p_venue_city), '') = '' OR coalesce(btrim(p_venue_country), '') = '' THEN
    RAISE EXCEPTION 'Missing required fields.';
  END IF;
  IF jsonb_array_length(coalesce(p_bands, '[]')) > 200 THEN
    RAISE EXCEPTION 'Too many bands.';
  END IF;

  INSERT INTO public.venues (name, city, country)
  VALUES (btrim(p_venue_name), btrim(p_venue_city), btrim(p_venue_country))
  ON CONFLICT DO NOTHING;
  SELECT id INTO v_venue FROM public.venues
  WHERE lower(btrim(name)) = lower(btrim(p_venue_name))
    AND lower(btrim(city)) = lower(btrim(p_venue_city))
    AND lower(btrim(country)) = lower(btrim(p_venue_country));

  SELECT id INTO v_event FROM public.events
  WHERE lower(btrim(title)) = lower(btrim(p_title)) AND date = p_date AND venue_id = v_venue
  LIMIT 1;
  IF v_event IS NULL THEN
    INSERT INTO public.events (title, date, venue_id, image_url)
    VALUES (btrim(p_title), p_date, v_venue, nullif(p_image_url, ''))
    RETURNING id INTO v_event;
  END IF;

  INSERT INTO public.logs (user_id, event_id, status, rating, review_text)
  VALUES (v_user, v_event, p_status, p_rating, nullif(p_review, ''));

  FOR v_band IN SELECT * FROM jsonb_array_elements(coalesce(p_bands, '[]')) LOOP
    v_name := btrim(v_band ->> 'name');
    CONTINUE WHEN coalesce(v_name, '') = '';
    SELECT id INTO v_artist FROM public.artists WHERE lower(name) = lower(v_name) LIMIT 1;
    IF v_artist IS NULL THEN
      INSERT INTO public.artists (spotify_id, name, genres)
      VALUES ('custom-' || gen_random_uuid(), v_name, '{}')
      RETURNING id INTO v_artist;
    END IF;
    INSERT INTO public.event_artists (event_id, artist_id, is_headliner)
    VALUES (v_event, v_artist, coalesce((v_band ->> 'isHeadliner')::boolean, false))
    ON CONFLICT DO NOTHING;
  END LOOP;

  RETURN v_event;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.log_gig FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_gig TO authenticated;

COMMIT;

-- Check: review the policies that are now active.
SELECT tablename, policyname, cmd FROM pg_policies WHERE schemaname = 'public' ORDER BY 1, 3, 2;

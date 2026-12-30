-- Notes were readable by anyone when the profile was public. They move to a table of
-- their own that only their owner can read.
BEGIN;

CREATE TABLE public.log_notes (
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  body text NOT NULL CHECK (btrim(body) <> ''),
  PRIMARY KEY (user_id, event_id),
  FOREIGN KEY (user_id, event_id) REFERENCES public.logs(user_id, event_id) ON DELETE CASCADE
);

ALTER TABLE public.log_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.log_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.log_notes TO authenticated;
CREATE POLICY "Manage own notes" ON public.log_notes FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

INSERT INTO public.log_notes (user_id, event_id, body)
SELECT user_id, event_id, review_text FROM public.logs WHERE btrim(review_text) <> '';

-- Same functions as before, saving the text in its new place.
CREATE OR REPLACE FUNCTION public.log_gig(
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

  INSERT INTO public.logs (user_id, event_id, status, rating)
  VALUES (v_user, v_event, p_status, p_rating);
  IF btrim(p_review) <> '' THEN
    INSERT INTO public.log_notes (user_id, event_id, body) VALUES (v_user, v_event, p_review);
  END IF;

  FOR v_band IN SELECT * FROM jsonb_array_elements(coalesce(p_bands, '[]')) LOOP
    v_name := btrim(v_band ->> 'name');
    CONTINUE WHEN coalesce(v_name, '') = '';
    SELECT id INTO v_artist FROM public.artists WHERE lower(name) = lower(v_name) LIMIT 1;
    IF v_artist IS NULL THEN
      INSERT INTO public.artists (name)
      VALUES (v_name)
      RETURNING id INTO v_artist;
    END IF;
    INSERT INTO public.event_artists (event_id, artist_id, is_headliner)
    VALUES (v_event, v_artist, coalesce((v_band ->> 'isHeadliner')::boolean, false))
    ON CONFLICT DO NOTHING;
  END LOOP;

  RETURN v_event;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_log_entry(
  p_event_id uuid, p_status text, p_rating numeric, p_review text, p_artist_ratings jsonb DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.logs (user_id, event_id, status, rating)
  VALUES (auth.uid(), p_event_id, p_status, p_rating)
  ON CONFLICT (user_id, event_id) DO UPDATE SET status = excluded.status, rating = excluded.rating;

  IF btrim(p_review) <> '' THEN
    INSERT INTO public.log_notes (user_id, event_id, body) VALUES (auth.uid(), p_event_id, p_review)
    ON CONFLICT (user_id, event_id) DO UPDATE SET body = excluded.body;
  ELSE
    DELETE FROM public.log_notes WHERE user_id = auth.uid() AND event_id = p_event_id;
  END IF;

  IF p_artist_ratings IS NOT NULL THEN
    DELETE FROM public.log_artist_ratings WHERE user_id = auth.uid() AND event_id = p_event_id;
    INSERT INTO public.log_artist_ratings (user_id, event_id, artist_id, rating)
    SELECT auth.uid(), p_event_id, key::uuid, value::numeric FROM jsonb_each(p_artist_ratings);
  END IF;
END;
$$;

ALTER TABLE public.logs DROP COLUMN review_text;

COMMIT;

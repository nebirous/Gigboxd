-- Replace Spotify with MusicBrainz. Run once, as a whole, after 20261226_data_security.sql.
-- Removes the data copied from Spotify (IDs, photos, genres): its terms do not allow keeping it.
BEGIN;

ALTER TABLE public.artists
  ADD COLUMN mbid UUID UNIQUE,
  ADD COLUMN disambiguation TEXT;

UPDATE public.artists SET image_url = NULL, genres = NULL
WHERE spotify_id NOT LIKE 'custom-%';

ALTER TABLE public.artists DROP COLUMN spotify_id;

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

  INSERT INTO public.logs (user_id, event_id, status, rating, review_text)
  VALUES (v_user, v_event, p_status, p_rating, nullif(p_review, ''));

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

COMMIT;

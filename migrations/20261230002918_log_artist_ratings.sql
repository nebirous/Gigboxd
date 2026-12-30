-- Personal ratings belong to a diary entry and to an artist on that specific bill.
CREATE TABLE public.log_artist_ratings (
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  artist_id uuid NOT NULL,
  rating numeric NOT NULL CHECK (rating BETWEEN 0.5 AND 5 AND mod(rating, 0.5) = 0),
  PRIMARY KEY (user_id, event_id, artist_id),
  FOREIGN KEY (user_id, event_id) REFERENCES public.logs(user_id, event_id) ON DELETE CASCADE,
  FOREIGN KEY (event_id, artist_id) REFERENCES public.event_artists(event_id, artist_id) ON DELETE CASCADE
);
CREATE INDEX log_artist_ratings_lineup_idx ON public.log_artist_ratings(event_id, artist_id);

ALTER TABLE public.log_artist_ratings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.log_artist_ratings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.log_artist_ratings TO authenticated;

CREATE POLICY "Read own artist ratings" ON public.log_artist_ratings FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Remove own artist ratings" ON public.log_artist_ratings FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Rate artists on an attended multi-artist bill" ON public.log_artist_ratings FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.logs l JOIN public.events e ON e.id = l.event_id
      WHERE l.user_id = log_artist_ratings.user_id AND l.event_id = log_artist_ratings.event_id
        AND l.status = 'Attended' AND e.date <= (now() AT TIME ZONE 'Europe/Madrid')::date
      FOR SHARE OF l
    )
    AND EXISTS (
      SELECT 1 FROM public.event_artists ea
      WHERE ea.event_id = log_artist_ratings.event_id AND ea.artist_id <> log_artist_ratings.artist_id
    )
  );

-- Also cover status changes made directly through the Data API.
CREATE FUNCTION public.clear_plan_artist_ratings() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.log_artist_ratings WHERE user_id = OLD.user_id AND event_id = OLD.event_id;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.clear_plan_artist_ratings FROM PUBLIC, anon, authenticated;
CREATE TRIGGER clear_plan_artist_ratings AFTER UPDATE OF status ON public.logs
  FOR EACH ROW WHEN (OLD.status = 'Attended' AND NEW.status = 'Going')
  EXECUTE FUNCTION public.clear_plan_artist_ratings();

-- Save the whole entry atomically. An omitted map preserves ratings, {} clears them.
CREATE FUNCTION public.save_log_entry(
  p_event_id uuid, p_status text, p_rating numeric, p_review text, p_artist_ratings jsonb DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.logs (user_id, event_id, status, rating, review_text)
  VALUES (auth.uid(), p_event_id, p_status, p_rating, p_review)
  ON CONFLICT (user_id, event_id) DO UPDATE SET
    status = excluded.status, rating = excluded.rating, review_text = excluded.review_text;

  IF p_artist_ratings IS NOT NULL THEN
    DELETE FROM public.log_artist_ratings WHERE user_id = auth.uid() AND event_id = p_event_id;
    INSERT INTO public.log_artist_ratings (user_id, event_id, artist_id, rating)
    SELECT auth.uid(), p_event_id, key::uuid, value::numeric FROM jsonb_each(p_artist_ratings);
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_log_entry FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_log_entry TO authenticated;

-- Manual entry creates the artists first. Resolve names only within the resulting
-- bill, failing the entire transaction if a name is missing or ambiguous.
CREATE FUNCTION public.log_gig_with_ratings(
  p_title text, p_date date, p_image_url text,
  p_venue_name text, p_venue_city text, p_venue_country text,
  p_status text, p_rating numeric, p_review text, p_bands jsonb
) RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_event uuid;
BEGIN
  v_event := public.log_gig(p_title, p_date, p_image_url, p_venue_name, p_venue_city,
                            p_venue_country, p_status, p_rating, p_review, p_bands);
  INSERT INTO public.log_artist_ratings (user_id, event_id, artist_id, rating)
  SELECT auth.uid(), v_event,
    (SELECT a.id FROM public.event_artists ea JOIN public.artists a ON a.id = ea.artist_id
     WHERE ea.event_id = v_event AND lower(a.name) = lower(btrim(band->>'name'))),
    (band->'rating')::numeric
  FROM jsonb_array_elements(p_bands) AS band WHERE band ? 'rating';
  RETURN v_event;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.log_gig_with_ratings FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_gig_with_ratings TO authenticated;

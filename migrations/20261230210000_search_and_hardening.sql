-- Accent-insensitive search, Supabase's advisor warnings, and the end of the
-- Ticketmaster and Setlist.fm imports.
BEGIN;

-- Same rule as fold() in src/lib/fold.ts: no accents, no capitals.
CREATE FUNCTION public.fold_text(value text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = '' AS $$
  SELECT btrim(lower(regexp_replace(normalize(value, NFD), '[\u0300-\u036f·´`]', '', 'g')))
$$;

ALTER TABLE public.artists ADD COLUMN search_name text GENERATED ALWAYS AS (public.fold_text(name)) STORED;
ALTER TABLE public.events ADD COLUMN search_title text GENERATED ALWAYS AS (public.fold_text(title)) STORED;
ALTER TABLE public.venues
  ADD COLUMN search_name text GENERATED ALWAYS AS (public.fold_text(name)) STORED,
  ADD COLUMN search_city text GENERATED ALWAYS AS (public.fold_text(city)) STORED;

-- Nothing was ever imported from these providers.
ALTER TABLE public.events DROP COLUMN ticketmaster_id, DROP COLUMN setlist_fm_id;
ALTER TABLE public.venues DROP COLUMN ticketmaster_id;

-- Trigger functions: fixed search_path, and not callable through the API.
ALTER FUNCTION public.handle_new_user() SET search_path = '';
ALTER FUNCTION public.set_profile_updated_at() SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.handle_new_user(), public.set_profile_updated_at() FROM PUBLIC, anon, authenticated;

-- Same rules as before, but the visitor is looked up once per query instead of once per row.
ALTER POLICY "Users can insert their own profile." ON public.profiles WITH CHECK ((SELECT auth.uid()) = id);
ALTER POLICY "Users can update own profile." ON public.profiles
  USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);
ALTER POLICY "Users can insert own logs." ON public.logs WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can update own logs." ON public.logs USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can delete own logs." ON public.logs USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can follow others." ON public.follows WITH CHECK ((SELECT auth.uid()) = follower_id);
ALTER POLICY "Users can unfollow." ON public.follows USING ((SELECT auth.uid()) = follower_id);
ALTER POLICY "Users can insert own best_gigs." ON public.best_gigs WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can update own best_gigs." ON public.best_gigs USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can delete own best_gigs." ON public.best_gigs USING ((SELECT auth.uid()) = user_id);

-- Lookups from the other side of each relation. log_posters needs none: its key already covers them.
CREATE INDEX event_artists_artist_id_idx ON public.event_artists (artist_id);
CREATE INDEX events_venue_id_idx ON public.events (venue_id);
CREATE INDEX logs_event_id_idx ON public.logs (event_id);
CREATE INDEX best_gigs_event_id_idx ON public.best_gigs (event_id);
CREATE INDEX follows_following_id_idx ON public.follows (following_id);

COMMIT;

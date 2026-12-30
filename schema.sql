-- Users (Extends Supabase Auth Auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  location TEXT,
  favorite_genres TEXT[] NOT NULL DEFAULT '{}',
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  onboarding_completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,24}$')
);

CREATE UNIQUE INDEX profiles_username_lower_unique ON public.profiles (lower(username));

-- Same rule as fold() in src/lib/fold.ts: no accents, no capitals.
CREATE FUNCTION public.fold_text(value text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = '' AS $$
  SELECT btrim(lower(regexp_replace(normalize(value, NFD), '[\u0300-\u036f·´`]', '', 'g')))
$$;

-- Artists
CREATE TABLE public.artists (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  mbid UUID UNIQUE, -- MusicBrainz ID; NULL for bands typed in by users
  name TEXT NOT NULL,
  disambiguation TEXT,
  image_url TEXT,
  genres TEXT[],
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  search_name TEXT GENERATED ALWAYS AS (public.fold_text(name)) STORED
);

-- Venues
CREATE TABLE public.venues (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  songkick_id TEXT UNIQUE,
  verified BOOLEAN NOT NULL DEFAULT FALSE, -- checked by the owner
  province TEXT,
  website TEXT,
  source_url TEXT,
  search_name TEXT GENERATED ALWAYS AS (public.fold_text(name)) STORED,
  search_city TEXT GENERATED ALWAYS AS (public.fold_text(city)) STORED
);

CREATE UNIQUE INDEX venues_identity_unique
  ON public.venues (lower(btrim(name)), lower(btrim(city)), lower(btrim(country)));

-- Events (Concerts/Festivals)
CREATE TABLE public.events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  venue_id UUID REFERENCES public.venues(id),
  image_url TEXT,
  is_festival BOOLEAN DEFAULT FALSE,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  end_date DATE, -- last day of a festival
  search_title TEXT GENERATED ALWAYS AS (public.fold_text(title)) STORED,
  CONSTRAINT events_end_after_start CHECK (end_date >= date)
);

-- Event Artists (Many-to-Many)
CREATE TABLE public.event_artists (
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  artist_id UUID REFERENCES public.artists(id) ON DELETE CASCADE,
  is_headliner BOOLEAN DEFAULT FALSE,
  PRIMARY KEY (event_id, artist_id)
);

-- Logs & Ratings (The "Diary" Entry)
CREATE TABLE public.logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('Attended', 'Going')) NOT NULL,
  rating DECIMAL(2,1) CHECK (rating >= 0.5 AND rating <= 5.0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(user_id, event_id),
  CONSTRAINT logs_going_without_rating CHECK (status = 'Attended' OR rating IS NULL)
);

-- Follows (Social Graph)
CREATE TABLE public.follows (
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  PRIMARY KEY (follower_id, following_id)
);

-- Best Gigs (up to six pinned favourite events per user profile)
CREATE TABLE public.best_gigs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0 AND position <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, position),
  UNIQUE(user_id, event_id)
);

-- Lookups from the other side of each relation. log_posters needs none: its key already covers them.
CREATE INDEX event_artists_artist_id_idx ON public.event_artists (artist_id);
CREATE INDEX events_venue_id_idx ON public.events (venue_id);
CREATE INDEX logs_event_id_idx ON public.logs (event_id);
CREATE INDEX best_gigs_event_id_idx ON public.best_gigs (event_id);
CREATE INDEX follows_following_id_idx ON public.follows (following_id);

-- RLS: Row-Level Security Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.best_gigs ENABLE ROW LEVEL SECURITY;

-- Profiles: Anyone can read, only users can update their own
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK ((SELECT auth.uid()) = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Artists, Venues, Events, Event_Artists: Public read, Service key write
CREATE POLICY "Public read access for artists." ON public.artists FOR SELECT USING (true);
CREATE POLICY "Public read access for venues." ON public.venues FOR SELECT USING (true);
CREATE POLICY "Public read access for events." ON public.events FOR SELECT USING (true);
CREATE POLICY "Public read access for event_artists." ON public.event_artists FOR SELECT USING (true);

-- Catalogue writes go through public.log_gig() or the server's secret key.

-- Logs: nights attended follow the profile's privacy; plans are only for their owner
CREATE POLICY "Owners see all their logs, others only nights attended by public profiles." ON public.logs FOR SELECT
  USING (user_id = (SELECT auth.uid())
    OR (status = 'Attended'
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = logs.user_id AND p.is_public)));
CREATE POLICY "Users can insert own logs." ON public.logs FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own logs." ON public.logs FOR UPDATE USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own logs." ON public.logs FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Follows: Public read, User write
CREATE POLICY "Public read access for follows." ON public.follows FOR SELECT USING (true);
CREATE POLICY "Users can follow others." ON public.follows FOR INSERT WITH CHECK ((SELECT auth.uid()) = follower_id);
CREATE POLICY "Users can unfollow." ON public.follows FOR DELETE USING ((SELECT auth.uid()) = follower_id);

-- Best Gigs: Public read, owners can manage their pinned events
CREATE POLICY "Best gigs are visible to their owner or for public profiles." ON public.best_gigs FOR SELECT
  USING (user_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = best_gigs.user_id AND p.is_public));
CREATE POLICY "Users can insert own best_gigs." ON public.best_gigs FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own best_gigs." ON public.best_gigs FOR UPDATE USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own best_gigs." ON public.best_gigs FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- Profile images are public; users may only manage files in their own folder.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']);

CREATE POLICY "Avatar images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users can upload own avatar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));
CREATE POLICY "Users can update own avatar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text))
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));
CREATE POLICY "Users can delete own avatar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));

-- Create a Trigger to Automatically Create Profile upon Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, full_name, avatar_url)
  VALUES (
    new.id,
    'user_' || substring(replace(new.id::text, '-', '') from 1 for 18),
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE OR REPLACE FUNCTION public.set_profile_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = '';

-- Trigger functions are not callable through the API.
REVOKE EXECUTE ON FUNCTION public.handle_new_user(), public.set_profile_updated_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.set_profile_updated_at();

CREATE TRIGGER on_log_updated
  BEFORE UPDATE ON public.logs
  FOR EACH ROW EXECUTE PROCEDURE public.set_profile_updated_at();

-- What someone wrote about a night. It lives apart from public.logs because entries of a
-- public profile can be read by anyone, and notes cannot.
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

-- Log a gig (venue, event, log, bands) in a single transaction.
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
REVOKE EXECUTE ON FUNCTION public.log_gig FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_gig TO authenticated;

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

-- Personal photos and the poster chosen for each diary entry. They live apart from
-- public.logs because entries of a public profile can be read by anyone, and these cannot.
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

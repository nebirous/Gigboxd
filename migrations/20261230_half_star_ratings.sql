-- Allow ratings from half a star. Run once in the Supabase SQL editor.
BEGIN;
ALTER TABLE public.logs DROP CONSTRAINT IF EXISTS logs_rating_check;
ALTER TABLE public.logs ADD CONSTRAINT logs_rating_check CHECK (rating >= 0.5 AND rating <= 5.0);
COMMIT;

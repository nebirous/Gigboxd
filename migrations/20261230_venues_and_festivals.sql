-- Venues the owner has checked, and festivals that last several days. Run once.
BEGIN;
ALTER TABLE public.venues
  ADD COLUMN verified boolean NOT NULL DEFAULT false,
  ADD COLUMN province text,
  ADD COLUMN website text,
  ADD COLUMN source_url text;
ALTER TABLE public.events
  ADD COLUMN end_date date,
  ADD CONSTRAINT events_end_after_start CHECK (end_date >= date);
COMMIT;

-- A plan says where someone is going to be. The site only shows it to its owner, but
-- anyone could still ask the database for the plans of a public profile.
BEGIN;

ALTER POLICY "Logs are visible to their owner or for public profiles." ON public.logs
  USING (user_id = (SELECT auth.uid())
    OR (status = 'Attended'
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = logs.user_id AND p.is_public)));

ALTER POLICY "Logs are visible to their owner or for public profiles." ON public.logs
  RENAME TO "Owners see all their logs, others only nights attended by public profiles.";

COMMIT;

# Gigboxd

**A diary for the concerts you go to.** Find the night, keep what you remember, and look back on years of live music. The interface is available in Spanish and English.

Two shows on the same tour are never the same night, so Gigboxd is built around one performance, in one place, on one date.

## What you can do

- **Find a concert** by artist, tour, festival, venue or city, past or upcoming. Accents and capitals don't matter. If it isn't there, add it yourself.
- **Keep your diary**: mark that you went or are going, rate the night in half stars, rate each artist on the bill and write down how it was.
- **Look back** on a timeline by year, with your most seen band, your most visited venue and the cities you've been to.
- **Give every night a poster**: concerts without an image get a pixel-art one, and you can pick another scene or use a photo of your own.
- **Show your favourites**: pin up to six nights to your profile and follow other people.
- **Choose what others see**: plans, notes, photos and ratings per artist are visible only to you, and the whole diary can be made private.

## Status

In development, with no public version yet. The catalogue is small and centred on Andalusia, Spain.

## Built with

Next.js, React, TypeScript, Tailwind CSS and Supabase (PostgreSQL with row-level security). Artist names come from [MusicBrainz](https://musicbrainz.org/).

## Explore the code

- [Discovery](src/app/discover/) and [artist pages](src/app/artist/)
- [Show logging](src/app/log/), [concert page](src/app/event/) and [diary](src/lib/diary.ts)
- [Profile](src/components/profile/) and [settings](src/app/settings/)
- [Interface texts](src/lib/i18n/dictionaries.ts) and [generated posters](src/lib/poster-pixel.ts)
- [Authentication](AUTHENTICATION.md) and [database schema](schema.sql)

## Local setup

Install dependencies with `npm ci`. Configure a dedicated Supabase project as described below, then run `npm run dev` and open [localhost:3000](http://localhost:3000).

## Environment

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Saving artists from MusicBrainz (no API key; free for non-commercial use only) also
needs `SUPABASE_SECRET_KEY` (server only, never prefix it with `NEXT_PUBLIC_`). Concerts
and venues come only from this project's own catalogue.

## Database

New project: run `schema.sql`. Existing project: run the files in `migrations/` you have not applied yet, in this order (not the alphabetical one):

1. `best_gigs.sql`
2. `20260816_profile_foundation.sql`
3. `20261226_data_security.sql`
4. `20261226_musicbrainz.sql`
5. `20261230_half_star_ratings.sql`
6. `20261230_venues_and_festivals.sql`
7. `20261230002918_log_artist_ratings.sql`
8. `20261230120000_log_photos_and_posters.sql`
9. `20261230200000_private_plans.sql`
10. `20261230210000_search_and_hardening.sql`
11. `20261230220000_private_notes.sql`

Sample data: `seed.sql` (three concerts, removed by `unseed.sql`) or the larger [Andalusian sample](datos/pruebas/README.md).

## Checks

Run `npm run lint`, `npm test` and `npm run build`. For end-to-end checks, see [manual testing](MANUAL_TESTING.md).
